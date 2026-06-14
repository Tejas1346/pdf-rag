const express = require('express');
const { Types } = require('mongoose');
const { OllamaEmbeddings } = require('@langchain/ollama');
const { ChatOllama } = require('@langchain/ollama');
const { HumanMessage } = require('@langchain/core/messages');
const auth = require('../middleware/auth');
const DocumentChunk = require('../models/DocumentChunk');

const router = express.Router();

const embeddings = new OllamaEmbeddings({
  model: 'nomic-embed-text',
  baseUrl: 'http://localhost:11434',
});

const llm = new ChatOllama({
  model: 'llama3',
  baseUrl: 'http://localhost:11434',
  temperature: 0.2,
});

router.post('/', auth, async (req, res) => {
  const { query, source } = req.body;
  if (!query || !query.trim()) {
    return res.status(400).json({ error: 'Query is required.' });
  }

  const userId = new Types.ObjectId(req.userId);

  try {
    const queryVector = await embeddings.embedQuery(query);

    // Filter by this user, and optionally by a specific document
    const filter = source
      ? { userId: { $eq: userId }, source: { $eq: source } }
      : { userId: { $eq: userId } };

    const results = await DocumentChunk.aggregate([
      {
        $vectorSearch: {
          index: 'vector_index',
          path: 'embedding',
          queryVector,
          numCandidates: 100,
          limit: 3,
          filter,
        },
      },
      {
        $project: {
          text: 1,
          source: 1,
          score: { $meta: 'vectorSearchScore' },
          _id: 0,
        },
      },
    ]);

    if (!results.length) {
      return res.json({ answer: 'No relevant content found in your documents.' });
    }

    const context = results.map((r, i) => `[Chunk ${i + 1}]\n${r.text}`).join('\n\n');

    const prompt = `You are a helpful assistant. Answer the question using ONLY the context below.
If the answer is not in the context, say "I don't have enough information in the document to answer that."

CONTEXT:
${context}

QUESTION: ${query}

ANSWER:`;

    const response = await llm.invoke([new HumanMessage(prompt)]);
    const answer = response.content.trim();

    res.json({
      answer,
      sources: results.map((r) => ({
        text: r.text.slice(0, 120) + '...',
        file: r.source,
      })),
    });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate answer.' });
  }
});

module.exports = router;
