const axios = require('axios');

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5000/api';
const ADMIN_SECRET = process.env.ADMIN_SECRET_KEY || 'admin_portal_override_passcode_99';

async function runPipelineTest() {
  console.log('====================================================');
  console.log('  SOCIAL FUSION BACKEND E2E PIPELINE INTEGRATION TEST');
  console.log('====================================================\n');

  let tokenA = '';
  let tokenB = '';
  let userA = null;
  let userB = null;
  let createdPostId = null;
  let createdSnapId = null;

  try {
    // ----------------------------------------------------
    // STEP 1: AUTH & OTP PIPELINE
    // ----------------------------------------------------
    console.log('[STEP 1] Testing Auth & OTP Pipeline...');

    // Register or login User A
    try {
      const regA = await axios.post(`${BASE_URL}/auth/register`, {
        username: `user_a_${Date.now()}`,
        fullName: 'Test User Alpha',
        email: `test_a_${Date.now()}@example.com`,
        password: 'password123'
      });
      tokenA = regA.data.token;
      userA = regA.data.user;
      console.log(`  ✓ Registered User A: ${userA.username} (${userA._id})`);
    } catch (e) {
      console.log('  Notice: User A registration fallback:', e.response?.data?.message || e.message);
    }

    // Register or login User B
    try {
      const regB = await axios.post(`${BASE_URL}/auth/register`, {
        username: `user_b_${Date.now()}`,
        fullName: 'Test User Beta',
        email: `test_b_${Date.now()}@example.com`,
        password: 'password123'
      });
      tokenB = regB.data.token;
      userB = regB.data.user;
      console.log(`  ✓ Registered User B: ${userB.username} (${userB._id})`);
    } catch (e) {
      console.log('  Notice: User B registration fallback:', e.response?.data?.message || e.message);
    }

    // Request OTP for User A
    const otpRes = await axios.post(`${BASE_URL}/auth/send-otp`, {
      target: userA.email
    });
    console.log(`  ✓ Send OTP Result: ${otpRes.data.message}`);

    // ----------------------------------------------------
    // STEP 2: GLOBAL SEARCH & FRIEND REQUESTS
    // ----------------------------------------------------
    console.log('\n[STEP 2] Testing Global Search & Friend Requests...');

    // Search for User B
    const searchRes = await axios.get(`${BASE_URL}/users/search?q=${userB.username}`, {
      headers: { Authorization: `Bearer ${tokenA}` }
    });
    console.log(`  ✓ Search query '${userB.username}' returned ${searchRes.data.length} match(es)`);

    // Send Friend Request from A to B
    const addRes = await axios.post(
      `${BASE_URL}/users/add-friend`,
      { friendId: userB._id },
      { headers: { Authorization: `Bearer ${tokenA}` } }
    );
    console.log(`  ✓ Add Friend Result: ${addRes.data.message}`);

    // Fetch Friend Requests for B
    const reqRes = await axios.get(`${BASE_URL}/users/friend-requests`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    console.log(`  ✓ Pending Requests for User B: ${reqRes.data.length}`);

    // Accept Friend Request as B
    const acceptRes = await axios.post(
      `${BASE_URL}/users/accept-request`,
      { senderId: userA._id },
      { headers: { Authorization: `Bearer ${tokenB}` } }
    );
    console.log(`  ✓ Accept Request Result: ${acceptRes.data.message}`);

    // ----------------------------------------------------
    // STEP 3: FEED & POSTS PIPELINE
    // ----------------------------------------------------
    console.log('\n[STEP 3] Testing Feed & Posts Pipeline...');

    // Create text post as A
    const postRes = await axios.post(
      `${BASE_URL}/posts`,
      { content: `E2E Automated Test Post ${Date.now()}` },
      { headers: { Authorization: `Bearer ${tokenA}` } }
    );
    createdPostId = postRes.data._id;
    console.log(`  ✓ Created Post ID: ${createdPostId}`);

    // Like post as B
    const likeRes = await axios.post(
      `${BASE_URL}/posts/${createdPostId}/like`,
      {},
      { headers: { Authorization: `Bearer ${tokenB}` } }
    );
    console.log(`  ✓ Toggled Like as User B (Total Likes: ${likeRes.data.likes.length})`);

    // Comment on post as B
    const commentRes = await axios.post(
      `${BASE_URL}/posts/${createdPostId}/comment`,
      { text: 'Automated comment verification!' },
      { headers: { Authorization: `Bearer ${tokenB}` } }
    );
    console.log(`  ✓ Added Comment as User B (Total Comments: ${commentRes.data.comments.length})`);

    // ----------------------------------------------------
    // STEP 4: CHAT & EPHEMERAL SNAP PIPELINE
    // ----------------------------------------------------
    console.log('\n[STEP 4] Testing Chat & Ephemeral Snap Pipeline...');

    // Send direct message A -> B
    const msgRes = await axios.post(
      `${BASE_URL}/messages`,
      {
        recipientId: userB._id,
        content: 'Hello from automated E2E test script!'
      },
      { headers: { Authorization: `Bearer ${tokenA}` } }
    );
    console.log(`  ✓ Sent Direct Message (Message ID: ${msgRes.data._id})`);

    // Send Ephemeral Snap A -> B
    const snapRes = await axios.post(
      `${BASE_URL}/snaps/send`,
      {
        recipientIds: [userB._id],
        isStory: false,
        mediaUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80'
      },
      { headers: { Authorization: `Bearer ${tokenA}` } }
    );
    createdSnapId = snapRes.data.snaps[0]._id;
    console.log(`  ✓ Sent Ephemeral Snap (Snap ID: ${createdSnapId})`);

    // View snap as B
    const viewRes = await axios.post(
      `${BASE_URL}/snaps/${createdSnapId}/view`,
      {},
      { headers: { Authorization: `Bearer ${tokenB}` } }
    );
    console.log(`  ✓ Viewed Snap as User B: ${viewRes.data.message}`);

    // ----------------------------------------------------
    // STEP 5: LIVE LOCATION 2DSPHERE PING
    // ----------------------------------------------------
    console.log('\n[STEP 5] Testing Live Location 2DSphere Ping...');

    const locRes = await axios.post(
      `${BASE_URL}/users/location`,
      { coordinates: [78.9629, 20.5937] },
      { headers: { Authorization: `Bearer ${tokenA}` } }
    );
    console.log(`  ✓ Location Ping Result: ${locRes.data.message} [${locRes.data.currentLocation.coordinates.join(', ')}]`);

    // ----------------------------------------------------
    // STEP 6: ADMIN SUPERVISION AUDIT LOG
    // ----------------------------------------------------
    console.log('\n[STEP 6] Testing Admin Supervision Audit Log Retrieval...');

    const auditRes = await axios.get(`${BASE_URL}/admin/audit-logs`, {
      headers: { 'x-admin-secret': ADMIN_SECRET }
    });
    console.log(`  ✓ Fetched ${auditRes.data.length} Master Audit Logs successfully`);

    console.log('\n====================================================');
    console.log('  ALL E2E PIPELINE TESTS PASSED SUCCESSFULLY! (100%)');
    console.log('====================================================\n');
  } catch (error) {
    console.error('\n❌ PIPELINE TEST FAILED AT STEP!');
    console.error('Error Details:', error.response?.data || error.message);
    process.exit(1);
  }
}

runPipelineTest();
