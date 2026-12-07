import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/ai/offer-letter', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Using static offer template.',
      });
    }

    const {
      candidateName,
      role,
      department,
      location,
      offeredCtcLpa,
      joiningDate,
      companyName,
    } = req.body ?? {};

    if (!candidateName || !role) {
      return res.status(400).json({ error: 'Missing required offer fields.' });
    }

    try {
      const prompt = [
        `Draft a concise, formal, warm employment offer letter body (3 short paragraphs, plain text, no subject line or signature block) for:`,
        `- Candidate: ${candidateName}`,
        `- Role: ${role}`,
        `- Department: ${department || 'Operations'}`,
        `- Location: ${location || 'India'}`,
        `- Annual CTC: INR ${offeredCtcLpa} LPA`,
        `- Joining Date: ${joiningDate}`,
        `- Company: ${companyName || 'Demo Company Pvt Ltd'}`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an HR compensation specialist writing concise, clear enterprise offer letters. Return only the 3-paragraph body text without markdown formatting.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const text = response.text?.trim();
      if (!text) {
        return res.status(502).json({ error: 'Empty response from model.' });
      }
      return res.json({ text });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate offer letter.';
      return res.status(502).json({ error: message });
    }
  });

  app.post('/api/ai/interview-summary', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Using static summary fallback.',
      });
    }

    const { candidateName, role, interviews } = req.body ?? {};
    if (!candidateName || !Array.isArray(interviews) || interviews.length === 0) {
      return res.status(400).json({
        error: 'Candidate name and interview feedback records are required.',
      });
    }

    try {
      const notesText = interviews
        .map(
          (i: {
            round?: string;
            interviewer?: string;
            rating?: number;
            recommendation?: string;
            comments?: string;
          }) =>
            `Round: ${i.round} | Interviewer: ${i.interviewer} | Rating: ${
              i.rating ?? 'Pending'
            }/5 | Recommendation: ${i.recommendation ?? 'Pending'} | Comments: ${
              i.comments || 'No comments recorded.'
            }`
        )
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Candidate: ${candidateName} (${role || 'Applicant'})\n\nInterview Records:\n${notesText}\n\nSummarize these interview notes into exactly 3 concise bullet points covering strengths, risks/gaps, and hiring readiness.`,
        config: {
          systemInstruction:
            'Return exactly 3 concise plain-text bullet points, each starting with "- ". Do not add extra headings or markdown.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const text = response.text?.trim();
      if (!text) {
        return res.status(502).json({ error: 'Empty response from model.' });
      }
      return res.json({ text });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to summarize interviews.';
      return res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TalentTrack server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
