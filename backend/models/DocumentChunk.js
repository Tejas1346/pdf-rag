const mongoose = require('mongoose');

const documentChunkSchema = new mongoose.Schema({
  text: { type: String, required: true },
  source: { type: String, required: true },      // top-level for Atlas filter index
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // top-level for Atlas filter index
  metadata: { type: Object, default: {} },
  embedding: { type: [Number], required: true },
}, { timestamps: true });

module.exports = mongoose.model('DocumentChunk', documentChunkSchema);
