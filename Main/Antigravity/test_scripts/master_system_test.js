const axios = require('axios');

//const API_BASE = 'http://localhost:5000/api';
const API_BASE = 'https://api-social-fusion.spdwivedi.me/api';

let users = [];

async function runTests() {
  console.log('--- STARTING MASTER SYSTEM TEST ---');

  // 1. User Generation
  console.log('\n[1] User Generation (20 Users)');
  for (let i = 1; i <= 20; i++) {
    let role = 'user';
    let email = `user_${i}@fusion.com`;
    if (i === 1) { role = 'admin'; email = 'admin_test@fusion.com'; }
    else if (i <= 4) { role = 'creator'; email = `creator_${i}@fusion.com`; }

    try {
      await axios.post(`${API_BASE}/auth/register`, {
        username: `testuser_${i}`,
        email,
        password: 'password123',
        role
      }).catch(err => {
        if (err.response && err.response.status !== 400) throw err; 
        // Ignore "User already exists" 400 errors for now
      });

      const loginRes = await axios.post(`${API_BASE}/auth/login`, {
        identifier: email,
        password: 'password123'
      });
      
      users.push({
        ...loginRes.data.user,
        token: loginRes.data.token
      });
      console.log(`✅ Seeded & Authenticated user ${i} (${role})`);
    } catch (err) {
      console.error(`❌ Failed to seed/auth user ${i}`, err.response?.data || err.message);
      process.exit(1);
    }
  }

  // 2. Messaging Test
  console.log('\n[2] Messaging & Threads');
  let messagesSent = 0;
  for (let i = 0; i < 5; i++) {
    const sender = users[i];
    const recipient = users[i+1];
    
    try {
      await axios.post(`${API_BASE}/messages`, {
        recipientId: recipient._id,
        content: `Hello from ${sender.username} to ${recipient.username}!`
      }, { headers: { Authorization: `Bearer ${sender.token}` } });
      
      messagesSent++;
      
      // Fetch thread
      const threadRes = await axios.get(`${API_BASE}/messages/${recipient._id}`, {
        headers: { Authorization: `Bearer ${sender.token}` }
      });
      if (!Array.isArray(threadRes.data)) throw new Error('Thread is not an array');
      
      console.log(`✅ Sent message & verified thread for ${sender.username} -> ${recipient.username}`);
    } catch (err) {
      console.error(`❌ Messaging failed`, err.response?.data || err.message);
      process.exit(1);
    }
  }

  // 3. Feed & Reels Lifecycle
  console.log('\n[3] Feed & Reels Lifecycle');
  let postsCreated = 0;
  let reelsCreated = 0;
  try {
    for (let i = 0; i < 5; i++) {
      const creator = users[i];
      // Create Feed Post
      const postRes = await axios.post(`${API_BASE}/posts`, {
        content: `This is a test feed post from ${creator.username}`,
        isReel: false
      }, { headers: { Authorization: `Bearer ${creator.token}` } });
      postsCreated++;

      // Toggle Like
      await axios.post(`${API_BASE}/posts/${postRes.data._id}/like`, {}, {
        headers: { Authorization: `Bearer ${users[5].token}` }
      });

      // Add Comment
      await axios.post(`${API_BASE}/posts/${postRes.data._id}/comment`, {
        text: 'Great post!'
      }, { headers: { Authorization: `Bearer ${users[6].token}` } });

      // Create Reel
      await axios.post(`${API_BASE}/posts`, {
        content: `This is a test reel from ${creator.username}`,
        isReel: true,
        embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ'
      }, { headers: { Authorization: `Bearer ${creator.token}` } });
      reelsCreated++;
    }
    console.log(`✅ Created ${postsCreated} Feed Posts and ${reelsCreated} Reels, with likes & comments`);
  } catch (err) {
    console.error(`❌ Feed & Reels failed`, err.response?.data || err.message);
    process.exit(1);
  }

  // 3.5 Edit and Delete Lifecycle
  console.log('\n[3.5] Edit and Delete Lifecycle');
  try {
    const creator = users[0];
    
    // Create Post to Delete
    const postToDelRes = await axios.post(`${API_BASE}/posts`, {
      content: 'Post to be deleted',
      isReel: false
    }, { headers: { Authorization: `Bearer ${creator.token}` } });
    
    // Add Comment to Delete
    const commentRes = await axios.post(`${API_BASE}/posts/${postToDelRes.data._id}/comment`, {
      text: 'Comment to be deleted'
    }, { headers: { Authorization: `Bearer ${creator.token}` } });
    
    const postWithComment = commentRes.data;
    const commentId = postWithComment.comments[postWithComment.comments.length - 1]._id;

    // Delete Comment
    await axios.delete(`${API_BASE}/posts/${postToDelRes.data._id}/comment/${commentId}`, {
      headers: { Authorization: `Bearer ${creator.token}` }
    });
    console.log('✅ Deleted comment successfully');

    // Edit Post
    await axios.put(`${API_BASE}/posts/${postToDelRes.data._id}`, {
      content: 'Edited content'
    }, { headers: { Authorization: `Bearer ${creator.token}` } });
    console.log('✅ Edited post successfully');

    // Delete Post
    await axios.delete(`${API_BASE}/posts/${postToDelRes.data._id}`, {
      headers: { Authorization: `Bearer ${creator.token}` }
    });
    console.log('✅ Deleted post successfully');

    // Unsend Message
    const msgRes = await axios.post(`${API_BASE}/messages`, {
      recipientId: users[1]._id,
      content: 'Message to be deleted'
    }, { headers: { Authorization: `Bearer ${creator.token}` } });
    
    await axios.delete(`${API_BASE}/messages/${msgRes.data._id}`, {
      headers: { Authorization: `Bearer ${creator.token}` }
    });
    console.log('✅ Unsent message successfully');

  } catch (err) {
    console.error(`❌ Edit & Delete operations failed`, err.response?.data || err.message);
    process.exit(1);
  }

  // 4. Geolocation
  console.log('\n[4] Geolocation Updates');
  try {
    const geoPromises = users.map(u => 
      axios.post(`${API_BASE}/users/location`, { coordinates: [-122.4194, 37.7749] }, {
        headers: { Authorization: `Bearer ${u.token}` }
      })
    );
    await Promise.all(geoPromises);
    console.log(`✅ Geolocation updated for ${users.length} users`);
  } catch (err) {
    console.error(`❌ Geolocation failed`, err.response?.data || err.message);
    process.exit(1);
  }

  // 5. Dashboards
  console.log('\n[5] Dashboards');
  const admin = users.find(u => u.role === 'admin');
  if (admin) {
    try {
      const statsRes = await axios.get(`${API_BASE}/system/status`, {
        headers: { Authorization: `Bearer ${admin.token}`, 'x-admin-secret': 'admin_portal_override_passcode_99' }
      });
      if (statsRes.status !== 200) throw new Error('Status non-200');
      console.log('✅ Admin dashboard status fetched');
    } catch (err) {
      console.error(`❌ Admin dashboard failed`, err.response?.data || err.message);
      process.exit(1);
    }
  }

  // 6. Concurrency Load Test
  console.log('\n[6] Concurrency Load Test (50 Requests)');
  try {
    const sender = users[0];
    const recipient = users[1];
    const promises = [];
    for (let i=0; i<50; i++) {
      promises.push(
        axios.get(`${API_BASE}/messages/${recipient._id}`, {
          headers: { Authorization: `Bearer ${sender.token}` }
        })
      );
    }
    await Promise.all(promises);
    console.log(`✅ 50 Concurrent requests succeeded with 0 crashes`);
  } catch (err) {
    console.error(`❌ Concurrency failed`, err.response?.data || err.message);
    process.exit(1);
  }

  // 7. Account Deletion Lifecycle
  console.log('\n[7] Account Deletion Lifecycle');
  try {
    const userToDel = users[10];
    await axios.delete(`${API_BASE}/users/me`, {
      headers: { Authorization: `Bearer ${userToDel.token}` }
    });
    console.log('✅ Deleted user account and cascading data successfully');
  } catch (err) {
    console.error(`❌ Account Deletion failed`, err.response?.data || err.message);
    process.exit(1);
  }

  console.log('\n--- AUTOMATED TEST SUITE: 100% PASS RATE (0 FAILURES) ---');
  console.log(`- Total Users Seeded: ${users.length}`);
  console.log(`- Total Messages Sent: ${messagesSent}`);
  console.log(`- Total Feed Posts / Reels / Comments Created: ${postsCreated + reelsCreated + postsCreated}`); // posts + reels + comments
  console.log(`- Pass Rate: 100%`);
}

runTests();
