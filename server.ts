import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  app.post('/api/audit', async (req, res) => {
    try {
      const { figmaDataUrl, actualDataUrl, targetWidth, targetHeight } = req.body ?? {};

      const figmaImg = parseDataUrl(figmaDataUrl);
      const actualImg = parseDataUrl(actualDataUrl);

      if (!figmaImg || !actualImg) {
        return res.status(400).json({
          error: 'Both Figma reference image and build screenshot must be valid base64 image data URLs.',
        });
      }

      const width = Number(targetWidth) || 375;
      const height = Number(targetHeight) || 812;

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Gemini API key is not configured in Settings > Secrets.',
        });
      }

      const prompt = `You are a Principal UI/UX Designer and Frontend QA Engineer performing a pixel-level design review.
Compare the Figma Design Reference (Image 1) against the Build Implementation Screenshot (Image 2).
Target viewport resolution: ${width}x${height} pixels.

Identify specific, actionable visual discrepancies across:
1. Spacing and Alignment (margins, padding, horizontal/vertical alignment, element shifts).
2. Typography (font size, weight, line-height, letter spacing, truncation, hierarchy).
3. Color and Contrast (surface colors, text colors, button fills, border contrast, opacity).
4. Layout, Scale, and Aspect Ratio (missing elements, clipped content, stretched/squashed components, border-radius mismatches).

Return a JSON array of concrete, non-redundant issues ordered by severity (critical first).
Each issue must include:
- title: concise, clear summary (max 8 words)
- description: clear, objective explanation of what differs and where on screen
- severity: one of 'critical', 'high', 'medium', 'low'
- category: one of 'layout', 'typography', 'color', 'spacing', 'resolution', 'other'
- expected: specific requirement visible in the Figma design
- actual: specific flaw visible in the build implementation`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { text: prompt },
            { inlineData: { mimeType: figmaImg.mimeType, data: figmaImg.data } },
            { inlineData: { mimeType: actualImg.mimeType, data: actualImg.data } },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                severity: { type: Type.STRING },
                category: { type: Type.STRING },
                expected: { type: Type.STRING },
                actual: { type: Type.STRING },
              },
              required: ['title', 'description', 'severity', 'category', 'expected', 'actual'],
            },
          },
        },
      });

      const rawText = (response.text ?? '[]').trim();
      let parsed: unknown = [];
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = [];
      }

      const validSeverities = new Set(['low', 'medium', 'high', 'critical']);
      const validCategories = new Set(['layout', 'typography', 'color', 'spacing', 'resolution', 'other']);

      const issues = Array.isArray(parsed)
        ? parsed.map((item: Record<string, unknown>, idx: number) => ({
            id: `ai-${Date.now()}-${idx}`,
            title: String(item.title || 'Visual Discrepancy'),
            description: String(item.description || ''),
            severity: validSeverities.has(String(item.severity).toLowerCase())
              ? String(item.severity).toLowerCase()
              : 'medium',
            category: validCategories.has(String(item.category).toLowerCase())
              ? String(item.category).toLowerCase()
              : 'other',
            expected: String(item.expected || ''),
            actual: String(item.actual || ''),
          }))
        : [];

      return res.json({ issues });
    } catch (error: unknown) {
      console.error('Design audit API error:', error);
      const message =
        error instanceof Error ? error.message : 'Unable to complete visual analysis.';
      return res.status(500).json({ error: message });
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DesignDiff Pro server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
