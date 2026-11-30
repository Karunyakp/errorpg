import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { classifyPath } from './src/utils/routing.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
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

function escapeJsonForHtmlScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function extractErrorDetails(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/403|PERMISSION_DENIED|API_KEY_INVALID|API key/i.test(raw)) {
    return {
      status: 403,
      message:
        'A valid paid Gemini API key is required for this studio model. Please configure GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return {
      status: 429,
      message:
        'API quota reached or a billing-enabled API key is required for this model. Check Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: raw || 'The studio request could not be completed.',
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '20mb' }));

  // 1. Health & diagnostic API
  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true, service: 'mallows-missing-garden' });
  });

  // 2. Post Office Art Studio — High-Resolution Image Generation (gemini-3-pro-image-preview)
  app.post('/api/studio/generate-image', async (req: Request, res: Response) => {
    const { prompt, imageSize = '1K', aspectRatio = '4:3' } = req.body ?? {};

    if (typeof prompt !== 'string' || prompt.trim().length < 3) {
      res.status(400).json({ error: 'Please describe the storybook artwork you want to paint.' });
      return;
    }

    const validSizes = new Set(['1K', '2K', '4K']);
    const validRatios = new Set(['1:1', '3:4', '4:3', '9:16', '16:9']);
    const chosenSize = validSizes.has(imageSize) ? imageSize : '1K';
    const chosenRatio = validRatios.has(aspectRatio) ? aspectRatio : '4:3';

    const ai = createGeminiClient();
    if (!ai) {
      res.status(403).json({
        error:
          'Gemini API key is not configured yet. Please attach a billing-enabled GEMINI_API_KEY in Settings > Secrets to paint postcards with gemini-3-pro-image-preview.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: {
          parts: [
            {
              text: `Hand-painted European storybook watercolor illustration on warm cream cotton paper, fine strawberry-ink linework, gentle cottagecore palette: ${prompt.trim()}`,
            },
          ],
        },
        config: {
          imageConfig: {
            aspectRatio: chosenRatio,
            imageSize: chosenSize,
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      let imageUrl: string | null = null;
      let caption = '';

      for (const part of parts) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType || 'image/png';
          imageUrl = `data:${mime};base64,${part.inlineData.data}`;
        } else if (part.text) {
          caption += part.text;
        }
      }

      if (!imageUrl) {
        res.status(502).json({
          error: 'The model completed without returning an image. Please try adjusting your description.',
        });
        return;
      }

      res.status(200).json({
        imageUrl,
        caption: caption.trim(),
        imageSize: chosenSize,
        aspectRatio: chosenRatio,
        model: 'gemini-3-pro-image-preview',
      });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Post Office Art Studio — Animate Photo into Video (gemini-omni-1.2-flash via Interactions API)
  app.post('/api/studio/animate-video', async (req: Request, res: Response) => {
    const { imageBase64, mimeType = 'image/png', prompt, aspectRatio = '16:9' } = req.body ?? {};

    if (typeof imageBase64 !== 'string' || imageBase64.trim().length < 20) {
      res.status(400).json({ error: 'Please upload a photo to animate first.' });
      return;
    }

    const chosenRatio = aspectRatio === '9:16' ? '9:16' : '16:9';
    const motionPrompt =
      typeof prompt === 'string' && prompt.trim().length > 0
        ? prompt.trim()
        : 'Gentle morning breeze rustles the petals and leaves as warm sunlight shimmers softly across the storybook scene.';

    const ai = createGeminiClient();
    if (!ai) {
      res.status(403).json({
        error:
          'Gemini API key is not configured yet. Please attach a billing-enabled GEMINI_API_KEY in Settings > Secrets to animate photos with gemini-omni-1.2-flash.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: [
            {
              type: 'image',
              mime_type: typeof mimeType === 'string' ? mimeType : 'image/png',
              data: imageBase64.replace(/^data:[^;]+;base64,/, ''),
            },
            {
              type: 'text',
              text: motionPrompt,
            },
          ],
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: chosenRatio,
          },
        },
        { timeout: 300000 },
      );

      const videoPart = interaction.output_video;
      if (!videoPart || (!videoPart.data && !videoPart.uri)) {
        res.status(502).json({
          error: 'Video generation finished without returning playable video data.',
        });
        return;
      }

      const videoMime = videoPart.mime_type || 'video/mp4';
      const videoUrl = videoPart.data
        ? `data:${videoMime};base64,${videoPart.data}`
        : videoPart.uri;

      res.status(200).json({
        videoUrl,
        aspectRatio: chosenRatio,
        model: 'gemini-omni-1.2-flash',
      });
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. Static assets and Vite middleware
  let vite: Awaited<ReturnType<typeof import('vite')['createServer']>> | null = null;
  const distDir = path.resolve(__dirname, 'dist');

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1d',
      }),
    );
  }

  // 5. Explicit server-controlled document handler supporting GET and HEAD with genuine HTTP 404
  app.use(async (req: Request, res: Response) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(405).set('Allow', 'GET, HEAD').end();
      return;
    }

    const classification = classifyPath(req.path);

    // Unmatched /api/* or missing static asset files return clean non-HTML 404
    if (classification.kind === 'api') {
      res.status(404).json({ error: 'API endpoint not found', path: req.path });
      return;
    }

    if (classification.kind === 'asset') {
      res.status(404).type('text/plain').send('Asset not found');
      return;
    }

    const isNotFound = classification.kind === 'not-found';
    const statusCode = isNotFound ? 404 : 200;

    // For HEAD requests, return exact headers and HTTP status without transferring HTML body
    if (req.method === 'HEAD') {
      res
        .status(statusCode)
        .set({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': isNotFound ? 'no-store' : 'no-cache',
          'X-Garden-Route-Status': isNotFound ? '404-lost-in-the-garden' : '200-village-found',
        })
        .end();
      return;
    }

    try {
      const templatePath = IS_PROD
        ? path.join(distDir, 'index.html')
        : path.resolve(__dirname, 'index.html');

      let html = await fs.readFile(templatePath, 'utf-8');
      if (vite) {
        html = await vite.transformIndexHtml(req.originalUrl, html);
      }

      const pageTitle =
        isNotFound || classification.kind === 'not-found-showcase'
          ? "404 — Lost in the Garden | Mallow's Missing Garden"
          : classification.kind === 'village-3d'
            ? "3D Miniature Village | Mallow's Missing Garden"
            : "Village Hearth Home | Mallow's Missing Garden";

      html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${pageTitle}</title>`);

      // Embed initial server-verified status and requested path so the SPA never redirects
      const bootstrapPayload = {
        isNotFound,
        statusCode,
        requestedPath: req.path,
        routeKind: classification.kind,
      };
      const bootstrapTag = `<script>window.__MALLOW_INITIAL_ROUTE__=${escapeJsonForHtmlScript(bootstrapPayload)};</script>`;
      html = html.replace('</head>', `  ${bootstrapTag}\n  </head>`);

      res
        .status(statusCode)
        .set({
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': isNotFound ? 'no-store' : 'no-cache',
          'X-Garden-Route-Status': isNotFound ? '404-lost-in-the-garden' : '200-village-found',
        })
        .send(html);
    } catch (err) {
      if (vite && err instanceof Error) {
        vite.ssrFixStacktrace(err);
      }
      console.error('Error rendering document:', err);
      res.status(500).type('text/plain').send('Internal Server Error');
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Mallow's Missing Garden listening on http://localhost:${PORT} (${IS_PROD ? 'production' : 'development'})`,
    );
  });
}

startServer();
