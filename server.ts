import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  CoachApiError,
  createLiveGeminiClient,
  processCoachRequest,
  type CoachRequestBody,
  type GeminiClientLike,
} from './src/server/coachService.ts';
import {
  createLiveExaminerClient,
  evaluateWritingSubmission,
  type EvaluateWritingBody,
} from './src/server/examinerService.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(options?: {
  geminiClient?: GeminiClientLike;
  examinerClient?: GeminiClientLike;
  model?: string;
}) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const getModel = () => options?.model || process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

  app.get('/api/health', (_req, res) => {
    const hasKey = Boolean(options?.geminiClient || (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()));
    res.json({
      ok: true,
      status: 'ready',
      configured: hasKey,
      model: getModel(),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/coach/chat', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      const client = options?.geminiClient || (apiKey ? createLiveGeminiClient(apiKey) : null);

      if (!client) {
        res.status(503).json({
          error: 'MISSING_API_KEY',
          message:
            'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as CoachRequestBody;
      const result = await processCoachRequest(body, client, getModel());
      res.json({ ok: true, data: result });
    } catch (err) {
      if (err instanceof CoachApiError) {
        res.status(err.status).json({
          error: err.code,
          message: err.message,
        });
        return;
      }
      res.status(500).json({
        error: 'INTERNAL_ERROR',
        message: 'Unexpected server error while processing coaching request.',
      });
    }
  });

  app.post('/api/writing/evaluate', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY?.trim();
      const client =
        options?.examinerClient ||
        options?.geminiClient ||
        (apiKey ? createLiveExaminerClient(apiKey) : null);

      if (!client) {
        res.status(503).json({
          error: 'MISSING_API_KEY',
          message:
            'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as EvaluateWritingBody;
      const result = await evaluateWritingSubmission(body, client, getModel());
      res.json({ ok: true, data: result });
    } catch (err) {
      if (err instanceof CoachApiError) {
        res.status(err.status).json({
          error: err.code,
          message: err.message,
        });
        return;
      }
      res.status(500).json({
        error: 'INTERNAL_ERROR',
        message: 'Unexpected server error while evaluating writing draft.',
      });
    }
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Study with AI server running on http://0.0.0.0:${PORT}`);
  });
}

// Only start HTTP server when executed directly (not when imported by test.ts)
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
