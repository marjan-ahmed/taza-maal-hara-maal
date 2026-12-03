import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Simple per-IP in-memory rate limiter (30 vision inspections / 5 min)
const rateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 30;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

interface InspectBody {
  imageBase64?: string;
  mimeType?: string;
  selectedProduceId?: string;
  selectedProduceName?: string;
  toneMode?: 'mixed' | 'english';
  knownProduceList?: string[];
}

const KNOWN_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'taza-maal-hara-maal' });
  });

  app.post('/api/vision/inspect', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Thora saans lein! Too many camera checks in a short window. Please wait a minute and try again.',
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Check Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as InspectBody;
    const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType = typeof body.mimeType === 'string' && KNOWN_MIME_TYPES.has(body.mimeType)
      ? body.mimeType
      : 'image/jpeg';

    if (!rawBase64 || rawBase64.length < 100 || rawBase64.length > 2_000_000) {
      res.status(400).json({
        error: 'Invalid or oversized camera frame. Keep the image concise and try again.',
      });
      return;
    }

    const cleanBase64 = rawBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const selectedName = typeof body.selectedProduceName === 'string' ? body.selectedProduceName.slice(0, 80) : '';
    const selectedId = typeof body.selectedProduceId === 'string' ? body.selectedProduceId.slice(0, 64) : '';
    const toneMode = body.toneMode === 'english' ? 'english' : 'mixed';
    const knownCatalog = Array.isArray(body.knownProduceList)
      ? body.knownProduceList.slice(0, 35).join(', ')
      : 'tomato, potato, onion, bhindi, green-chilli, mango, banana, apple, guava, watermelon, lemon, ginger, garlic, cucumber, spinach, bitter-gourd, bottle-gourd, brinjal, cauliflower, pomegranate, orange, melon, grapes, papaya, tinde, tori';

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = `You are Chacha Maal-Daar, a street-smart, honest Pakistani sabzi mandi produce selector and visual inspector.
CRITICAL EPISTEMIC RULES:
1. NEVER claim to know taste, sweetness, juiciness, aroma, hollowness, or physical softness/firmness from a photograph. Only describe what is visually observable (skin color, sheen, spots, wrinkles, bruising, cracks, stem condition, visible size/shape).
2. Always list the key physical checks the camera CANNOT verify in "cannotVerifyByCamera" and give 1 specific hands-on test in "actionableTouchPrompt".
3. Distinguish identification from quality: if the user selected "${selectedName || 'open scan mode'}" (id: "${selectedId || 'none'}"), check whether the photo actually shows that produce. Set matchStatus to:
   - "confirmed" if it clearly matches the selected produce (or if open scan mode clearly sees a fruit/vegetable).
   - "different_produce" if the user asked for e.g. Tomato but the photo shows Onion or Potato.
   - "uncertain" if blurry, too dark, obstructed, or ambiguous.
   - "not_produce" if the frame shows people, walls, receipts, or non-produce items.
4. Locate the main produce item in the frame using "detectedCircle": estimate its center (centerX 0..100 from left, centerY 0..100 from top) and radiusPct (12..46, percentage of the shorter frame side) so a round border wraps tightly around that specific item. If no produce is visible, default to centerX: 50, centerY: 50, radiusPct: 24.
5. Use Pakistani context where appropriate (e.g., Desi vs Farmi tomato, Sindhri/Chaunsa mango, tender slim bhindi, tinde, tori).
6. Matched produce ID MUST be one of [${knownCatalog}] or "unknown" if not in that list.
7. Tone mode is "${toneMode}": ${
      toneMode === 'mixed'
        ? 'Write "beopariLine" in crisp, witty Pakistani Roman Urdu + English (e.g., "Rang toh mast hai, ab haath se daba kar bhi check karo!"). Keep visualObservations in clear English.'
        : 'Write "beopariLine" in crisp, witty Pakistani-English market banter.'
    }`;

    const userPrompt = selectedName
      ? `The shopper selected "${selectedName}" (${selectedId}). Inspect this snapshot from their camera. Verify whether it really is ${selectedName}, return tight detectedCircle coordinates around the main item, describe visible surface & color cues honestly, estimate visual ripeness if clear, state what the camera cannot verify, and give one tactile test to perform.`
      : `Open Mandi Scan: Identify what fruit or vegetable is in this snapshot (prefer Pakistani produce names and varieties if recognizable), return tight detectedCircle coordinates around the main item, assess only visible skin/color/surface cues honestly, state what the camera cannot verify, and give one tactile test to perform.`;

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        matchStatus: {
          type: Type.STRING,
          description: 'One of: confirmed, different_produce, uncertain, not_produce',
        },
        detectedProduceName: {
          type: Type.STRING,
          description: 'Plain name of detected produce, e.g. Tomato (Tamatar) or Unclear Object',
        },
        matchedProduceId: {
          type: Type.STRING,
          description: 'Matching catalog slug id from the known list, or unknown',
        },
        varietyHint: {
          type: Type.STRING,
          description: 'Likely Pakistani variety hint if visible, or "Variety unclear from angle"',
        },
        confidence: {
          type: Type.INTEGER,
          description: 'Visual identification confidence from 0 to 100',
        },
        visualQualityBadge: {
          type: Type.STRING,
          description: 'One of: looks_fresh, check_closely, visible_damage, unclear',
        },
        visualObservations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2 to 4 concise factual observations strictly visible in the photo',
        },
        ripenessEstimate: {
          type: Type.STRING,
          description: 'Visual ripeness estimate with uncertainty caveat if needed',
        },
        cannotVerifyByCamera: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2 to 3 traits camera cannot verify (firmness, smell, internal rot, sweetness)',
        },
        actionableTouchPrompt: {
          type: Type.STRING,
          description: 'One concrete physical test the shopper should do with their hands or nose now',
        },
        beopariLine: {
          type: Type.STRING,
          description: 'Short 1-sentence street-smart Beopari remark matching requested tone',
        },
        detectedCircle: {
          type: Type.OBJECT,
          properties: {
            centerX: {
              type: Type.INTEGER,
              description: 'Horizontal center percentage 0 to 100 from left edge',
            },
            centerY: {
              type: Type.INTEGER,
              description: 'Vertical center percentage 0 to 100 from top edge',
            },
            radiusPct: {
              type: Type.INTEGER,
              description: 'Circle radius as percentage 12 to 46 of shorter image edge',
            },
          },
          required: ['centerX', 'centerY', 'radiusPct'],
        },
      },
      required: [
        'matchStatus',
        'detectedProduceName',
        'matchedProduceId',
        'varietyHint',
        'confidence',
        'visualQualityBadge',
        'visualObservations',
        'ripenessEstimate',
        'cannotVerifyByCamera',
        'actionableTouchPrompt',
        'beopariLine',
        'detectedCircle',
      ],
    };

    const callVisionModel = (model: string, thinkingLevel: ThinkingLevel) =>
      ai.models.generateContent({
        model,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            {
              text: userPrompt,
            },
          ],
        },
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel },
          responseMimeType: 'application/json',
          responseSchema,
        },
      });

    try {
      let response;
      try {
        response = await callVisionModel('gemini-4-hydrogen', ThinkingLevel.LOW);
      } catch (primaryErr: unknown) {
        const primaryMsg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        if (primaryMsg.includes('429') || primaryMsg.includes('RESOURCE_EXHAUSTED')) {
          response = await callVisionModel('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL);
        } else {
          throw primaryErr;
        }
      }

      const rawText = (response.text || '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from vision service. Please retry.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err: unknown) {
      console.error('Gemini vision inspect error:', err);
      const message = err instanceof Error ? err.message : String(err);
      const status = message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
        ? 429
        : message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
        ? 403
        : 500;
      res.status(status).json({
        error:
          status === 429
            ? 'Gemini API quota is exhausted (0 RPM on free tier in this region). Please attach a billing-enabled API key in Settings > Secrets or try again shortly.'
            : status === 403
            ? 'Gemini API key error. Please verify your key in Settings > Secrets.'
            : 'Could not inspect this snapshot. Try moving closer with clearer light.',
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Taza Maal Hara Maal server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
