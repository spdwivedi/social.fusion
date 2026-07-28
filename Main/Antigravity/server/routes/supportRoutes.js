const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const AuditLog = require('../models/AuditLog');

router.post('/bug-report', authMiddleware, async (req, res) => {
  try {
    const { title, description, category } = req.body;
    if (!title || !description) {
      return res.status(400).json({ message: 'Title and description are required' });
    }

    await AuditLog.create({
      eventType: 'auth_event',
      userId: req.user.id,
      payload: { action: 'bug_report_submitted', title, category, description }
    });

    console.log(`[BUG REPORT] Submitted by user ${req.user.id}: ${title}`);
    res.json({ message: 'Bug report submitted successfully! Thank you for helping improve Social Fusion.' });
  } catch (error) {
    console.error('Bug report error:', error);
    res.status(500).json({ message: 'Failed to submit bug report' });
  }
});

module.exports = router;
