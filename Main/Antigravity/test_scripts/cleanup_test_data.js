const mongoose = require('mongoose');
require('dotenv').config({ path: '../server/.env' });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/social-fusion';

async function cleanup() {
  console.log('--- STARTING ADMIN FALLBACK CLEANUP ---');
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB.');

    const db = mongoose.connection.db;

    // We target any user with email ending in @fusion.com OR username starting with testuser_
    const userQuery = {
      $or: [
        { email: { $regex: /@fusion\.com$/i } },
        { username: { $regex: /^testuser_/i } }
      ]
    };

    const usersToDelete = await db.collection('users').find(userQuery).toArray();
    const userIds = usersToDelete.map(u => u._id);

    if (userIds.length === 0) {
      console.log('No test users found to clean up.');
    } else {
      console.log(`Found ${userIds.length} test users to purge.`);

      // 1. Delete Messages
      const msgRes = await db.collection('messages').deleteMany({
        $or: [{ senderId: { $in: userIds } }, { recipientId: { $in: userIds } }]
      });
      console.log(`Deleted ${msgRes.deletedCount} messages.`);

      // 2. Delete Posts & Reels
      const postRes = await db.collection('posts').deleteMany({ authorId: { $in: userIds } });
      console.log(`Deleted ${postRes.deletedCount} posts/reels.`);

      // 3. Remove Comments from all remaining posts where author is test user
      const commentRes = await db.collection('posts').updateMany(
        {},
        { $pull: { comments: { userId: { $in: userIds } } } }
      );
      console.log(`Removed comments from ${commentRes.modifiedCount} posts.`);

      // 4. Delete Audit Logs
      const auditRes = await db.collection('auditlogs').deleteMany({ userId: { $in: userIds } });
      console.log(`Deleted ${auditRes.deletedCount} audit logs.`);

      // 5. Delete Users
      const userDelRes = await db.collection('users').deleteMany(userQuery);
      console.log(`Deleted ${userDelRes.deletedCount} user accounts.`);
    }

    console.log('--- CLEANUP COMPLETE ---');
  } catch (error) {
    console.error('Cleanup Error:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

cleanup();
