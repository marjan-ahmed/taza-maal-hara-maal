import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Simple per-IP in-memory rate limiter (150 live vision frames / 5 min)
const rateMap = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 150;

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
  produceCriteria?: {
    visualChecks?: string[];
    redFlags?: string[];
  };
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
        error: 'Thora saans lein! Live scanner cooled down for a minute — tap Check Now or wait briefly.',
      });
      return;
    }

    const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim() || '';
    const geminiKey = process.env.GEMINI_API_KEY?.trim() || '';
    const hasAnthropic = Boolean(anthropicKey && anthropicKey !== 'MY_ANTHROPIC_API_KEY');
    const hasGemini = Boolean(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY');

    if (!hasAnthropic && !hasGemini) {
      res.status(503).json({
        error: 'Vision API key is not configured on the server. Add ANTHROPIC_API_KEY or GEMINI_API_KEY in Settings > Secrets.',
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

    const goodCriteria = Array.isArray(body.produceCriteria?.visualChecks)
      ? body.produceCriteria!.visualChecks.slice(0, 4).map((s) => String(s).slice(0, 120)).join('; ')
      : '';
    const redFlagCriteria = Array.isArray(body.produceCriteria?.redFlags)
      ? body.produceCriteria!.redFlags.slice(0, 4).map((s) => String(s).slice(0, 120)).join('; ')
      : '';

    const qualityRubric = goodCriteria
      ? `TARGET PRODUCE VISUAL CRITERIA FOR ${selectedName}: Good indicators = [${goodCriteria}]. Reject/do NOT circle items showing = [${redFlagCriteria}].`
      : `PRODUCE-SPECIFIC VISUAL QUALITY RULES: Apply the real Pakistani mandi criteria for whichever fruit/veg you spot (e.g., Onions: dry tight neck, crisp unbroken papery skin, no green sprouts/black mold; Tomatoes: even red/blush color, green star calyx, no water-soaked splits/dark sunken spots; Potatoes: dry matte skin, zero green patches or sprouts; Bhindi: small/slim bright green, no dark bruised tips; Mangoes: plump cheeks, golden-yellow blush, no sap burns/wrinkles; Brinjal/Tinde/Tori/Gobhi: spotless firm skin/tight florets).`;

    const systemInstruction = `You are Chacha Maal-Daar, a street-smart Pakistani sabzi mandi real-time produce inspector.
CRITICAL EPISTEMIC & ANTI-BACKGROUND RULES:
1. NEVER claim to know taste, sweetness, juiciness, aroma, hollowness, or physical softness/firmness from a photograph. Describe strictly what is visually observable.
2. List physical checks the camera CANNOT verify in "cannotVerifyByCamera" and give 1 specific hands-on test in "actionableTouchPrompt".
3. Identification check: if the user selected "${selectedName || 'open scan mode'}" (id: "${selectedId || 'none'}"), set matchStatus to:
   - "confirmed" if the matching produce is visible (or if open scan mode clearly sees fruits/vegetables).
   - "different_produce" if the user asked for e.g. Tomato but the photo shows Onion or Potato.
   - "uncertain" if too blurry, pitch dark, or ambiguous.
   - "not_produce" if no produce is visible.
4. BASKET/BACKGROUND GUARDRAIL: NEVER mistake a green, blue, teal, or colored plastic basket, colander, crate, mesh bag, or table surface peeking through gaps between produce for green shoots, mold, or unripe patches! Only inspect blemishes/sprouts directly growing ON the produce skin/stem itself.
5. ${qualityRubric}
6. MULTI-ITEM LIVE CART SELECTION ("detectedCircles"): Scan the ENTIRE frame (including corners and edges—never just center). Circle ONLY individual pieces of the confirmed/dominant produce that pass visual quality standards (up to 8 best picks).
   - STRICTLY DO NOT circle empty basket corners, container rims, loose dry peel scraps, hands, or a different mixed-in item (for example, do NOT circle a white garlic bulb when the dominant/target produce is red onions).
   - Wrap EACH individual piece tightly (typically radiusPct 6..16 for items in a basket/pile; up to 26 only if one single large produce item fills the frame). NEVER draw one mega-circle enclosing 3-5 items together.
   - "centerX": integer 4..96 (% from left of that exact single piece)
   - "centerY": integer 8..92 (% from top of that exact single piece)
   - "radiusPct": integer 5..26 (% of shorter frame side tightly wrapping that single piece)
   - "reason": 2-4 words citing the specific produce detail (e.g., "Tight dry neck", "Even red + calyx", "Slim bright green")
   If matchStatus is NOT "confirmed" or NO pieces pass quality standards, return [].
7. Matched produce ID MUST be one of [${knownCatalog}] or "unknown".
8. Tone mode "${toneMode}": ${
      toneMode === 'mixed'
        ? 'Write "beopariLine" in crisp Roman Urdu + English (e.g., "Hari circle wale daane clean lag rahe hain, ab haath se check karo!").'
        : 'Write "beopariLine" in crisp Pakistani-English market banter.'
    }`;

    const userPrompt = selectedName
      ? `LIVE CART SCAN for "${selectedName}" (${selectedId}). Ignore baskets/containers/other mixed items, circle ONLY individual clean good-quality pieces of ${selectedName} tightly in "detectedCircles".`
      : `LIVE OPEN CART SCAN: Identify the dominant produce across the frame, ignore baskets/containers/holes and mixed-in scraps, and circle ONLY individual clean good-quality pieces tightly in "detectedCircles".`;

    const extractJsonObject = (text: string) => {
      const stripped = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
      const start = stripped.indexOf('{');
      if (start === -1) {
        throw new Error('Malformed JSON from vision service.');
      }
      const end = stripped.lastIndexOf('}');
      const slice = end > start ? stripped.slice(start, end + 1) : stripped.slice(start);
      try {
        return JSON.parse(slice);
      } catch {
        // Strip trailing commas if present
        const noTrailing = slice.replace(/,\s*([}\]])/g, '$1');
        try {
          return JSON.parse(noTrailing);
        } catch {
          // Repair truncated tail inside an array/object (e.g. truncated mid-detectedCircles)
          const lastObjEnd = noTrailing.lastIndexOf('}');
          if (lastObjEnd > 0) {
            const candidate = noTrailing.slice(0, lastObjEnd + 1);
            // Balance unclosed brackets/braces cleanly
            let openBraces = 0;
            let openBrackets = 0;
            let inString = false;
            let escaped = false;
            for (let i = 0; i < candidate.length; i++) {
              const ch = candidate[i];
              if (escaped) {
                escaped = false;
                continue;
              }
              if (ch === '\\') {
                escaped = true;
                continue;
              }
              if (ch === '"') {
                inString = !inString;
                continue;
              }
              if (inString) continue;
              if (ch === '{') openBraces++;
              else if (ch === '}') openBraces--;
              else if (ch === '[') openBrackets++;
              else if (ch === ']') openBrackets--;
            }
            const repaired =
              candidate.replace(/,\s*$/, '') +
              ']'.repeat(Math.max(0, openBrackets)) +
              '}'.repeat(Math.max(0, openBraces));
            return JSON.parse(repaired);
          }
          throw new Error('Malformed JSON from vision service.');
        }
      }
    };

    const callClaudeVision = async (model: string) => {
      const claudePrompt = `${userPrompt}

Respond with ONLY a raw compact single-line JSON object matching this exact structure (no markdown fences):
{
  "matchStatus": "confirmed" | "different_produce" | "uncertain" | "not_produce",
  "detectedProduceName": "string",
  "matchedProduceId": "slug from known list or unknown",
  "varietyHint": "string",
  "confidence": 0-100,
  "visualQualityBadge": "looks_fresh" | "check_closely" | "visible_damage" | "unclear",
  "visualObservations": ["2 concise visible facts"],
  "ripenessEstimate": "string",
  "cannotVerifyByCamera": ["2 non-visual checks"],
  "actionableTouchPrompt": "1 hands-on test",
  "beopariLine": "1 witty street-smart line",
  "detectedCircles": [
    { "centerX": 4-96, "centerY": 8-92, "radiusPct": 5-26, "reason": "2-4 word visual detail" }
  ]
}`;

      const apiRes = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': anthropicKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model,
          max_tokens: 1400,
          system: systemInstruction,
          messages: [
            {
              role: 'user',
              content: [
                {
                  type: 'image',
                  source: {
                    type: 'base64',
                    media_type: mimeType,
                    data: cleanBase64,
                  },
                },
                {
                  type: 'text',
                  text: claudePrompt,
                },
              ],
            },
          ],
        }),
      });

      if (!apiRes.ok) {
        const errPayload = await apiRes.text().catch(() => '');
        const err = new Error(`Anthropic API ${apiRes.status}: ${errPayload.slice(0, 200)}`);
        (err as Error & { statusCode?: number }).statusCode = apiRes.status;
        throw err;
      }

      const payload = (await apiRes.json()) as {
        content?: Array<{ type?: string; text?: string }>;
      };
      const textBlock = payload.content?.find((c) => c.type === 'text')?.text || '';
      if (!textBlock.trim()) {
        throw new Error('Empty response from Claude vision service.');
      }
      return extractJsonObject(textBlock);
    };

    const callGeminiVision = async () => {
      const ai = new GoogleGenAI({
        apiKey: geminiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          matchStatus: {
            type: Type.STRING,
            description: 'One of: confirmed, different_produce, uncertain, not_produce',
          },
          detectedProduceName: {
            type: Type.STRING,
            description: 'Plain name of detected produce, e.g. Tomato (Tamatar) or Onion (Pyaaz)',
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
          detectedCircles: {
            type: Type.ARRAY,
            description: 'Up to 8 individual pieces across the frame that visually look good/fresh',
            items: {
              type: Type.OBJECT,
              properties: {
                centerX: {
                  type: Type.INTEGER,
                  description: 'Horizontal center percentage 4 to 96 from left edge',
                },
                centerY: {
                  type: Type.INTEGER,
                  description: 'Vertical center percentage 8 to 92 from top edge',
                },
                radiusPct: {
                  type: Type.INTEGER,
                  description: 'Circle radius percentage 6 to 32 of shorter image edge',
                },
                reason: {
                  type: Type.STRING,
                  description: '2-4 words why this specific piece looks good',
                },
              },
              required: ['centerX', 'centerY', 'radiusPct', 'reason'],
            },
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
          'detectedCircles',
        ],
      };

      const runGemini = (model: string, thinkingLevel: ThinkingLevel) =>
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

      let response;
      try {
        response = await runGemini('gemini-4-hydrogen', ThinkingLevel.MINIMAL);
      } catch (primaryErr: unknown) {
        const primaryMsg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        if (primaryMsg.includes('429') || primaryMsg.includes('RESOURCE_EXHAUSTED')) {
          response = await runGemini('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL);
        } else {
          throw primaryErr;
        }
      }

      const rawText = (response.text || '').trim();
      if (!rawText) {
        throw new Error('Empty response from Gemini vision service.');
      }
      return extractJsonObject(rawText);
    };

    try {
      let parsed: unknown;
      if (hasAnthropic) {
        try {
          parsed = await callClaudeVision('claude-haiku-4-5-20251001');
        } catch (claudeErr: unknown) {
          const code = (claudeErr as Error & { statusCode?: number }).statusCode;
          if (code === 404 || code === 529) {
            parsed = await callClaudeVision('claude-sonnet-4-20250514');
          } else {
            throw claudeErr;
          }
        }
      } else {
        parsed = await callGeminiVision();
      }

      if (parsed && typeof parsed === 'object') {
        const resultObj = parsed as Record<string, unknown>;
        if (resultObj.matchStatus !== 'confirmed') {
          resultObj.detectedCircles = [];
        } else if (Array.isArray(resultObj.detectedCircles)) {
          resultObj.detectedCircles = resultObj.detectedCircles
            .filter(
              (c): c is Record<string, unknown> =>
                Boolean(c && typeof c === 'object' && Number.isFinite(Number((c as Record<string, unknown>).centerX)) && Number.isFinite(Number((c as Record<string, unknown>).centerY)))
            )
            .slice(0, 8)
            .map((c) => ({
              centerX: Math.round(Math.max(4, Math.min(96, Number(c.centerX)))),
              centerY: Math.round(Math.max(8, Math.min(92, Number(c.centerY)))),
              radiusPct: Math.round(Math.max(5, Math.min(26, Number(c.radiusPct) || 11))),
              reason: typeof c.reason === 'string' ? c.reason.slice(0, 40) : undefined,
            }));
        }
      }

      res.json(parsed);
    } catch (err: unknown) {
      console.error('Vision inspect error:', err instanceof Error ? err.message : 'Unknown error');
      const message = err instanceof Error ? err.message : String(err);
      const code = (err as Error & { statusCode?: number }).statusCode;
      const status =
        code === 429 || message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : code === 401 || code === 403 || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : 500;
      res.status(status).json({
        error:
          status === 429
            ? 'Vision API rate limit reached right now. Wait a moment and tap Check Now.'
            : status === 403
            ? 'Vision API key was rejected. Please verify ANTHROPIC_API_KEY or GEMINI_API_KEY in Settings > Secrets.'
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
