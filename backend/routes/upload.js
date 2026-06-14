const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { Types } = require('mongoose');
const { OllamaEmbeddings } = require('@langchain/ollama');
const { RecursiveCharacterTextSplitter } = require('@langchain/textsplitters');
const auth = require('../middleware/auth');
const DocumentChunk = require('../models/DocumentChunk');

const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

const embeddings = new OllamaEmbeddings({
  model: 'nomic-embed-text',
  baseUrl: 'http://localhost:11434',
});

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 500,
  chunkOverlap: 50,
});

router.post('/', auth, upload.single('pdf'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No PDF file provided.' });
  }

  const userId = new Types.ObjectId(req.userId);
  const filename = req.file.originalname;

  try {
    const parsed = await pdfParse(req.file.buffer);
    const rawText = parsed.text;

    if (!rawText.trim()) {
      return res.status(422).json({ error: 'PDF contains no extractable text.' });
    }

    const docs = await splitter.createDocuments([rawText]);

    // Replace only this user's version of this specific file
    await DocumentChunk.deleteMany({ userId, source: filename });

    const BATCH = 5;
    let saved = 0;

    for (let i = 0; i < docs.length; i += BATCH) {
      const batch = docs.slice(i, i + BATCH);
      const texts = batch.map((d) => d.pageContent);
      const vectors = await embeddings.embedDocuments(texts);

      const chunkDocs = batch.map((doc, idx) => ({
        text: doc.pageContent,
        source: filename,
        userId,
        metadata: { ...doc.metadata, source: filename },
        embedding: vectors[idx],
      }));

      await DocumentChunk.insertMany(chunkDocs);
      saved += chunkDocs.length;
    }

    res.json({
      message: 'PDF processed successfully.',
      chunks: saved,
      filename,
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message || 'Failed to process PDF.' });
  }
});

module.exports = router;
