const express = require('express');
const axios = require('axios');
const path = require('path');
const fs = require('fs');
const Document = require('../models/Document');
const Syllabus = require('../models/Syllabus');
const { cosineSimilarity } = require('ml-distance');
const { auth } = require('../middleware/auth');
const { extractResumeText } = require('../services/resumeParserService');

const router = express.Router();
const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

/** Map branch shorthand to syllabus stream */
function branchToStream(branch) {
  if (!branch) return null;
  const b = String(branch).toLowerCase();
  if (b.includes('computer') || b === 'cse') return 'Computer Engineering';
  if (b.includes('information') || b === 'it') return 'Information Technology';
  if (b.includes('mechanical') || b === 'mech') return 'Mechanical Engineering';
  if (b.includes('civil')) return 'Civil Engineering';
  if (b.includes('electrical') || b === 'eee') return 'Electrical Engineering';
  if (b.includes('electron') || b === 'entc' || b === 'ece') return 'Electronics & Telecommunication';
  return null;
}

/** Build context string for RAG by source (resume | syllabus | notes). Returns { context, sourceLabel } */
async function getContextBySource(source, user) {
  if (source === 'resume') {
    const resumeUrl = user?.profile?.resumeUrl;
    if (!resumeUrl) return { context: '', sourceLabel: 'resume' };
    const absolutePath = path.join(__dirname, '../../', resumeUrl.replace(/^\//, ''));
    if (!fs.existsSync(absolutePath)) return { context: '', sourceLabel: 'resume' };
    const text = await extractResumeText(absolutePath);
    return { context: text || 'No text extracted from resume.', sourceLabel: 'Your resume' };
  }

  if (source === 'syllabus') {
    const stream = branchToStream(user?.profile?.branch) || 'Computer Engineering';
    const year = user?.profile?.year || 1;
    const syllabi = await Syllabus.find({ stream, year }).lean();
    if (!syllabi.length) return { context: 'No syllabus found for your branch/year.', sourceLabel: 'Syllabus' };
    const parts = syllabi.map((s) => {
      const subjList = (s.subjects || []).map((sub) => {
        const units = (sub.syllabus?.units || []).map((u) => `Unit: ${u.title}; Topics: ${(u.topics || []).join(', ')}`);
        return `${sub.code} ${sub.name} (${sub.credits} cr)\n${units.join('\n')}`;
      }).join('\n');
      return `Year ${s.year} Semester ${s.semester} (${s.stream}):\n${subjList}`;
    });
    return { context: parts.join('\n\n'), sourceLabel: 'Syllabus' };
  }

  if (source === 'notes') {
    const noteQuery = { 'metadata.type': 'note' };
    if (user.role === 'student') {
      noteQuery.$or = [
        { uploader: user._id },
        { 'metadata.visibility': { $in: ['public', 'students'] } },
      ];
    } else {
      noteQuery['metadata.visibility'] = { $in: ['public', 'students', 'teachers'] };
    }
    const docs = await Document.find(noteQuery).select('title chunks').lean();
    const parts = docs.map((d) => {
      const text = (d.chunks || []).map((c) => c.text).filter(Boolean).join('\n');
      return `[${d.title}]\n${text}`;
    }).filter(Boolean);
    return { context: parts.length ? parts.join('\n\n---\n\n') : 'No notes available. Upload notes in Documents (type: Note).', sourceLabel: 'Notes' };
  }

  return { context: '', sourceLabel: '' };
}

// Ask question (supports source: general | resume | syllabus | notes)
router.post('/ask', auth, async (req, res) => {
  try {
    const { question, filters, source = 'general' } = req.body;

    let context = '';
    let sourceLabel = '';
    let sources = [];

    if (source === 'resume' || source === 'syllabus' || source === 'notes') {
      const result = await getContextBySource(source, req.user);
      context = result.context;
      sourceLabel = result.sourceLabel;
      const prompt = context
        ? `Use the following context to answer the question. Answer only based on this context. If the answer is not in the context, say so.\n\nContext (${sourceLabel}):\n${context.substring(0, 14000)}\n\nQuestion: ${question}\n\nAnswer:`
        : `No context available for ${sourceLabel || source}. ${question}\n\nAnswer based on what you know or say that no document is available.`;
      const groqResponse = await axios.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: GROQ_MODEL,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 2000,
          temperature: 0.3,
        },
        { headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` } }
      );
      const answer = groqResponse.data.choices[0].message.content;
      return res.json({
        answer,
        sources: sourceLabel ? [{ text: sourceLabel, document: sourceLabel, page: undefined }] : [],
        sourceUsed: source,
      });
    }

    // General: existing embedding-based doc retrieval + optional web
    const extractor = await require('@xenova/transformers').pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    const queryOutput = await extractor(question, { pooling: 'mean', normalize: true });
    const queryEmbedding = Array.from(queryOutput.data);

    let query = { chunks: { $exists: true, $ne: [] } };
    if (req.user.role === 'student') {
      query['metadata.visibility'] = { $in: ['public', 'students'] };
    } else if (req.user.role === 'teacher') {
      query['metadata.visibility'] = { $in: ['public', 'students', 'teachers'] };
    }
    if (filters) {
      if (filters.semester) query['metadata.semester'] = filters.semester;
      if (filters.subject) query['metadata.subject'] = filters.subject;
      if (filters.type) query['metadata.type'] = filters.type;
    }

    const documents = await Document.find(query);
    let relevantChunks = [];
    for (const doc of documents) {
      for (const chunk of doc.chunks) {
        const similarity = cosineSimilarity(queryEmbedding, chunk.embedding);
        if (similarity > 0.7) {
          relevantChunks.push({ ...chunk, similarity, document: doc.title });
        }
      }
    }
    relevantChunks.sort((a, b) => b.similarity - a.similarity);
    const topChunks = relevantChunks.slice(0, 5);
    sources = topChunks.map((c) => ({ text: c.text, document: c.document, page: c.page }));
    const avgSimilarity = topChunks.length ? topChunks.reduce((s, c) => s + c.similarity, 0) / topChunks.length : 0;

    let webContext = '';
    let webSource = null;
    if (topChunks.length === 0 || avgSimilarity < 0.5) {
      try {
        const ddgRes = await axios.get(`https://api.duckduckgo.com/?q=${encodeURIComponent(question)}&format=json`, { timeout: 5000 });
        const data = ddgRes.data;
        if (data.AbstractText) {
          webContext = data.AbstractText;
          webSource = data.AbstractURL || 'DuckDuckGo';
        } else if (data.RelatedTopics && data.RelatedTopics.length > 0) {
          const first = data.RelatedTopics[0];
          const snippet = typeof first === 'object' && first.Text ? first.Text : (first.Text || '');
          if (snippet) {
            webContext = snippet;
            webSource = typeof first === 'object' && first.FirstURL ? first.FirstURL : 'DuckDuckGo';
          }
        }
      } catch (e) {}
    }

    const docContext = topChunks.map((c) => c.text).join('\n');
    context = webContext ? `${docContext}\n\n[Additional from web]: ${webContext}` : docContext;
    const prompt = context
      ? `Context: ${context}\n\nQuestion: ${question}\n\nAnswer based on the context. If from web, mention it. If not enough info, say so.`
      : `Question: ${question}\n\nAnswer to the best of your knowledge.`;

    const groqResponse = await axios.post(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: GROQ_MODEL,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 2000,
      },
      { headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` } }
    );
    const answer = groqResponse.data.choices[0].message.content;

    res.json({
      answer,
      sources,
      webSource: webSource || undefined,
      sourceUsed: 'general',
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
