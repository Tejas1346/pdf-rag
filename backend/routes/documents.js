const express = require('express');
const { Types } = require('mongoose');
const auth = require('../middleware/auth');
const DocumentChunk = require('../models/DocumentChunk');

const router = express.Router();

// GET /api/documents — list all PDFs uploaded by the current user
router.get('/', auth, async (req, res) => {
  try {
    const docs = await DocumentChunk.aggregate([
      { $match: { userId: new Types.ObjectId(req.userId) } },
      { $group: { _id: '$source', uploadedAt: { $max: '$createdAt' } } },
      { $sort: { uploadedAt: -1 } },
      { $project: { _id: 0, name: '$_id', uploadedAt: 1 } },
    ]);
    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch documents.' });
  }
});

// DELETE /api/documents/:name — remove a specific document for the current user
router.delete('/:name', auth, async (req, res) => {
  try {
    await DocumentChunk.deleteMany({
      userId: new Types.ObjectId(req.userId),
      source: req.params.name,
    });
    res.json({ message: 'Document deleted.' });
  } catch {
    res.status(500).json({ error: 'Failed to delete document.' });
  }
});

module.exports = router;
