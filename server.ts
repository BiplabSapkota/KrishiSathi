import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { GoogleGenAI, Modality, type LiveServerMessage } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { NEPAL_DISTRICT_ALLOWLIST, retrieveKnowledge } from './server/data/nepalData.ts';
import { fetchKalimatiLivePrices } from './server/services/kalimatiMarket.ts';
import {
  ADVICE_RESPONSE_SCHEMA,
  buildLiveVoiceInstruction,
  buildStreamingChatInstruction,
  buildSystemInstruction,
  sanitizeStructuredAdvice,
} from './server/ai/promptAndValidation.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TEXT_MODEL_ID = 'gemini-helium';
const LIVE_MODEL_ID = 'gemini-4-live';
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const apiKey = process.env.GEMINI_API_KEY;

const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

// Dedicated module-scope v1beta client required for Gemini Live API (BidiGenerateContent)
const liveAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

interface WeatherCacheEntry {
  timestamp: number;
  payload: unknown;
}
const weatherCache = new Map<string, WeatherCacheEntry>();
const WEATHER_TTL_MS = 10 * 60 * 1000;

function formatAiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'AI service rate limit or free-tier quota reached. Please wait a moment and try again.',
    };
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API access denied or key invalid. Please check your configured secret in Settings > Secrets.',
    };
  }
  if (msg.includes('404') || msg.includes('NOT_FOUND')) {
    return {
      status: 502,
      message: 'Requested AI model is temporarily unavailable. Please try again later.',
    };
  }
  return {
    status: 500,
    message: 'Unable to reach the agricultural AI service right now. Please try again.',
  };
}

function buildContextSummary(context: unknown): string {
  if (!context || typeof context !== 'object') return 'No farm context provided.';
  const c = context as Record<string, unknown>;
  const lines: string[] = [];
  if (typeof c.farmerName === 'string' && c.farmerName.trim()) lines.push(`Farmer Name: ${c.farmerName.slice(0, 80)}`);
  if (typeof c.district === 'string' && c.district.trim()) lines.push(`District: ${c.district.slice(0, 80)}`);
  if (typeof c.municipality === 'string' && c.municipality.trim()) lines.push(`Municipality: ${c.municipality.slice(0, 100)}`);
  if (typeof c.farmName === 'string' && c.farmName.trim()) lines.push(`Selected Farm/Plot: ${c.farmName.slice(0, 100)}`);
  if (typeof c.areaSummary === 'string' && c.areaSummary.trim()) lines.push(`Farm Area: ${c.areaSummary.slice(0, 80)}`);
  if (typeof c.irrigation === 'string' && c.irrigation.trim()) lines.push(`Irrigation: ${c.irrigation.slice(0, 80)}`);
  if (typeof c.farmingType === 'string' && c.farmingType.trim()) lines.push(`Farming Type: ${c.farmingType.slice(0, 80)}`);
  if (typeof c.cropName === 'string' && c.cropName.trim()) lines.push(`Crop: ${c.cropName.slice(0, 80)}`);
  if (typeof c.cropVariety === 'string' && c.cropVariety.trim()) lines.push(`Variety: ${c.cropVariety.slice(0, 80)}`);
  if (typeof c.cropStage === 'string' && c.cropStage.trim()) lines.push(`Crop Stage: ${c.cropStage.slice(0, 80)}`);
  if (typeof c.plantingDate === 'string' && c.plantingDate.trim()) lines.push(`Planting Date: ${c.plantingDate.slice(0, 40)}`);
  if (typeof c.daysSincePlanting === 'number' && Number.isFinite(c.daysSincePlanting) && c.daysSincePlanting >= 0) {
    lines.push(`Days Since Planting: ${Math.floor(c.daysSincePlanting)}`);
  }
  if (typeof c.recentFertilizers === 'string' && c.recentFertilizers.trim()) {
    lines.push(`Recorded Fertilizers: ${c.recentFertilizers.slice(0, 450)}`);
  }
  if (typeof c.recentActivities === 'string' && c.recentActivities.trim()) {
    lines.push(`Recent Activities: ${c.recentActivities.slice(0, 450)}`);
  }
  return lines.length > 0 ? lines.join('\n') : 'No farm context provided.';
}

const app = express();
app.use(express.json({ limit: '7mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'smart-krishi-api',
    aiConfigured: Boolean(ai),
    liveVoiceConfigured: Boolean(liveAi),
    textModel: TEXT_MODEL_ID,
    liveModel: LIVE_MODEL_ID,
  });
});

app.get('/api/districts', (_req, res) => {
  res.json({ districts: NEPAL_DISTRICT_ALLOWLIST });
});

app.get('/api/weather', async (req, res) => {
  const slugParam = typeof req.query.district === 'string' ? req.query.district.trim().toLowerCase() : 'kathmandu';
  const district = NEPAL_DISTRICT_ALLOWLIST.find((d) => d.slug === slugParam);
  if (!district) {
    res.status(400).json({ error: 'Selected district is not supported for live weather lookup.' });
    return;
  }

  const cached = weatherCache.get(district.slug);
  if (cached && Date.now() - cached.timestamp < WEATHER_TTL_MS) {
    res.json(cached.payload);
    return;
  }

  try {
    const params = new URLSearchParams({
      latitude: String(district.lat),
      longitude: String(district.lon),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
      hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset',
      timezone: 'Asia/Kathmandu',
      forecast_days: '5',
    });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      res.status(503).json({
        error: 'Live weather provider returned an error. Showing unavailable state.',
        source: 'Open-Meteo',
      });
      return;
    }

    const data = (await response.json()) as {
      current?: Record<string, number | string>;
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_probability_max?: number[];
        precipitation_sum?: number[];
        sunrise?: string[];
        sunset?: string[];
      };
      hourly?: {
        time?: string[];
        temperature_2m?: number[];
        relative_humidity_2m?: number[];
        precipitation_probability?: number[];
      };
      timezone?: string;
    };

    const hourlyTimes = data.hourly?.time ?? [];
    const currentHourPrefix = typeof data.current?.time === 'string' ? data.current.time.slice(0, 13) : '';
    let startIdx = currentHourPrefix
      ? hourlyTimes.findIndex((t) => t.slice(0, 13) >= currentHourPrefix)
      : 0;
    if (startIdx < 0) startIdx = 0;

    const payload = {
      district,
      source: 'Open-Meteo',
      sourceUrl: 'https://open-meteo.com/',
      timezone: data.timezone ?? 'Asia/Kathmandu',
      updatedAt: new Date().toISOString(),
      current: data.current ?? null,
      daily: data.daily ?? null,
      next12Hours: hourlyTimes.slice(startIdx, startIdx + 12).map((t, offset) => {
        const idx = startIdx + offset;
        return {
          time: t,
          temperature: data.hourly?.temperature_2m?.[idx] ?? null,
          humidity: data.hourly?.relative_humidity_2m?.[idx] ?? null,
          rainChance: data.hourly?.precipitation_probability?.[idx] ?? null,
        };
      }),
    };

    weatherCache.set(district.slug, { timestamp: Date.now(), payload });
    res.json(payload);
  } catch {
    res.status(503).json({
      error: 'Unable to fetch live weather from Open-Meteo right now.',
      source: 'Open-Meteo',
    });
  }
});

// Live daily wholesale crop prices directly from official Kalimati Market Board
app.get('/api/market', async (req, res) => {
  const lang: 'ne' | 'en' = req.query.lang === 'en' ? 'en' : 'ne';
  try {
    const liveData = await fetchKalimatiLivePrices(lang);
    res.json(liveData);
  } catch {
    res.status(503).json({
      error:
        lang === 'ne'
          ? 'कालीमाटी बजारको प्रत्यक्ष मूल्य अहिले तान्न सकिएन। कृपया केही समयपछि पुनः प्रयास गर्नुहोस्।'
          : 'Unable to fetch live prices from Kalimati Market right now. Please retry shortly.',
      source: 'Kalimati Fruits & Vegetable Market Development Board',
      sourceUrl: 'https://kalimatimarket.gov.np/price',
    });
  }
});

// Real-time Server-Sent Events (SSE) streaming chat using Gemini Interactions API
app.post('/api/ai/chat/stream', async (req, res) => {
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server yet. Please configure it in Settings > Secrets.',
    });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 2000) {
    res.status(400).json({ error: 'Please enter a valid question (up to 2000 characters).' });
    return;
  }

  const language: 'ne' | 'en' = body.language === 'en' ? 'en' : 'ne';
  const contextObj = body.context as Record<string, unknown> | undefined;
  const cropHint = typeof contextObj?.cropName === 'string' ? contextObj.cropName : undefined;

  const history = Array.isArray(body.history)
    ? body.history
        .filter(
          (item): item is { role: string; text: string } =>
            Boolean(item) &&
            typeof (item as Record<string, unknown>).role === 'string' &&
            typeof (item as Record<string, unknown>).text === 'string'
        )
        .slice(-8)
        .map((item) => `${item.role === 'assistant' ? 'Smart Krishi' : 'Farmer'}: ${item.text.slice(0, 700)}`)
        .join('\n')
    : '';

  const matchedKnowledge = retrieveKnowledge(message, cropHint);
  const systemInstruction = buildStreamingChatInstruction(language, matchedKnowledge);

  const userPrompt = [
    'Farmer & Farm Context:',
    buildContextSummary(contextObj),
    '',
    history ? `Recent Conversation:\n${history}\n` : '',
    `Current Farmer Question:\n${message}`,
  ]
    .filter(Boolean)
    .join('\n');

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const sendEvent = (event: string, data: unknown) => {
    if (!res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    }
  };

  sendEvent('meta', {
    sources: matchedKnowledge.map((k) => ({
      id: k.id,
      title: k.title,
      sourceName: k.sourceName,
      lastReviewedAt: k.lastReviewedAt,
    })),
  });

  try {
    const stream = await ai.interactions.create({
      model: TEXT_MODEL_ID,
      input: userPrompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      stream: true,
      store: false,
    });

    for await (const event of stream) {
      if (res.writableEnded) break;
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        sendEvent('delta', { text: event.delta.text });
      }
    }
    sendEvent('done', { ok: true });
    res.end();
  } catch (err) {
    const { message: errMsg } = formatAiError(err);
    sendEvent('error', { error: errMsg });
    res.end();
  }
});

// Structured non-streaming chat endpoint (kept for structured JSON callers)
app.post('/api/ai/chat', async (req, res) => {
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server yet. Please configure it in Settings > Secrets.',
    });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 2000) {
    res.status(400).json({ error: 'Please enter a valid question (up to 2000 characters).' });
    return;
  }

  const language: 'ne' | 'en' = body.language === 'en' ? 'en' : 'ne';
  const mode: 'chat' | 'voice' = body.channel === 'voice_helpline' ? 'voice' : 'chat';
  const contextObj = body.context as Record<string, unknown> | undefined;
  const cropHint = typeof contextObj?.cropName === 'string' ? contextObj.cropName : undefined;

  const history = Array.isArray(body.history)
    ? body.history
        .filter(
          (item): item is { role: string; text: string } =>
            Boolean(item) &&
            typeof (item as Record<string, unknown>).role === 'string' &&
            typeof (item as Record<string, unknown>).text === 'string'
        )
        .slice(-8)
        .map((item) => `${item.role === 'assistant' ? 'Smart Krishi' : 'Farmer'}: ${item.text.slice(0, 600)}`)
        .join('\n')
    : '';

  const matchedKnowledge = retrieveKnowledge(message, cropHint);
  const allowedSources = matchedKnowledge.map((k) => k.sourceName);
  const systemInstruction = buildSystemInstruction(language, mode, matchedKnowledge);

  const userPrompt = [
    'Farmer & Farm Context:',
    buildContextSummary(contextObj),
    '',
    history ? `Recent Conversation:\n${history}\n` : '',
    `Current Farmer Question:\n${message}`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: TEXT_MODEL_ID,
      input: userPrompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: mode === 'voice' ? 'low' : 'medium' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ADVICE_RESPONSE_SCHEMA,
      },
      store: false,
    });

    const advice = sanitizeStructuredAdvice(interaction.output_text, language, allowedSources);
    res.json({
      advice,
      matchedKnowledge: matchedKnowledge.map((k) => ({
        id: k.id,
        title: k.title,
        sourceName: k.sourceName,
        lastReviewedAt: k.lastReviewedAt,
      })),
    });
  } catch (err) {
    const { status, message: errMsg } = formatAiError(err);
    res.status(status).json({ error: errMsg });
  }
});

// Multimodal crop photograph preliminary check
app.post('/api/ai/crop-health', async (req, res) => {
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server yet. Please configure it in Settings > Secrets.',
    });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const cropName = typeof body.cropName === 'string' ? body.cropName.trim().slice(0, 100) : '';
  const symptoms = typeof body.symptoms === 'string' ? body.symptoms.trim().slice(0, 1500) : '';
  const onset = typeof body.onset === 'string' ? body.onset.trim().slice(0, 200) : '';
  const imageBase64Raw = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
  const mimeTypeRaw = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
  const language: 'ne' | 'en' = body.language === 'en' ? 'en' : 'ne';

  if (!cropName) {
    res.status(400).json({ error: 'Please select or enter the crop name.' });
    return;
  }
  if (!imageBase64Raw || !ALLOWED_IMAGE_MIMES.has(mimeTypeRaw)) {
    res.status(400).json({ error: 'Please upload a valid JPEG, PNG, or WebP photograph.' });
    return;
  }

  const base64Data = imageBase64Raw.includes(',') ? imageBase64Raw.split(',')[1] : imageBase64Raw;
  const approxBytes = Buffer.byteLength(base64Data, 'base64');
  if (approxBytes === 0 || approxBytes > MAX_IMAGE_BYTES) {
    res.status(400).json({ error: 'Image must be non-empty and 4 MB or smaller.' });
    return;
  }

  const matchedKnowledge = retrieveKnowledge(`${cropName} ${symptoms}`, cropName);
  const allowedSources = matchedKnowledge.map((k) => k.sourceName);
  const systemInstruction = buildSystemInstruction(language, 'crop_health', matchedKnowledge);

  const promptText = [
    'Farmer & Farm Context:',
    buildContextSummary(body.context),
    '',
    `Crop Selected: ${cropName}`,
    symptoms ? `Farmer Symptom Notes: ${symptoms}` : 'Farmer Symptom Notes: Not provided.',
    onset ? `When Symptoms Started: ${onset}` : 'When Symptoms Started: Not provided.',
    '',
    'Carefully inspect the attached crop photograph for preliminary observations only. Remember to communicate uncertainty clearly and avoid claiming a laboratory-confirmed diagnosis.',
  ].join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: TEXT_MODEL_ID,
      input: [
        {
          type: 'image',
          mime_type: mimeTypeRaw as 'image/jpeg' | 'image/png' | 'image/webp',
          data: base64Data,
        },
        {
          type: 'text',
          text: promptText,
        },
      ],
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'medium' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ADVICE_RESPONSE_SCHEMA,
      },
      store: false,
    });

    const advice = sanitizeStructuredAdvice(interaction.output_text, language, allowedSources);
    res.json({
      advice,
      matchedKnowledge: matchedKnowledge.map((k) => ({
        id: k.id,
        title: k.title,
        sourceName: k.sourceName,
        lastReviewedAt: k.lastReviewedAt,
      })),
    });
  } catch (err) {
    const { status, message: errMsg } = formatAiError(err);
    res.status(status).json({ error: errMsg });
  }
});

const RECOMMENDATION_SCHEMA = {
  type: 'object',
  properties: {
    recommendedAction: { type: 'string' },
    reason: { type: 'string' },
    timing: { type: 'string' },
    priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
    cropStage: { type: 'string' },
    supportingInfo: { type: 'string' },
    uncertaintyLevel: { type: 'string', enum: ['low', 'moderate', 'high'] },
    uncertaintyNote: { type: 'string' },
    missingInfoQuestions: { type: 'array', items: { type: 'string' } },
    precautions: { type: 'array', items: { type: 'string' } },
    recommendExpert: { type: 'boolean' },
    category: { type: 'string', enum: ['general', 'fertilizer', 'irrigation', 'weather', 'health', 'harvest'] },
  },
  required: [
    'recommendedAction',
    'reason',
    'timing',
    'priority',
    'cropStage',
    'supportingInfo',
    'uncertaintyLevel',
    'uncertaintyNote',
    'missingInfoQuestions',
    'precautions',
    'recommendExpert',
    'category',
  ],
};

// Context-aware crop lifecycle recommendation endpoint
app.post('/api/ai/recommend', async (req, res) => {
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server. Set it in Settings > Secrets.',
    });
    return;
  }

  const body = req.body as Record<string, unknown>;
  const language: 'ne' | 'en' = body.language === 'en' ? 'en' : 'ne';
  const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1500) : '';
  const crop = (body.crop && typeof body.crop === 'object' ? body.crop : {}) as Record<string, unknown>;
  const fertilizers = Array.isArray(body.fertilizers) ? body.fertilizers.slice(0, 15) : [];
  const activities = Array.isArray(body.activities) ? body.activities.slice(0, 20) : [];
  const observations = Array.isArray(body.observations) ? body.observations.slice(0, 8) : [];
  const weather = (body.weather && typeof body.weather === 'object' ? body.weather : null) as Record<string, unknown> | null;

  const cropName = typeof crop.cropName === 'string' ? crop.cropName.slice(0, 80) : 'Not specified';
  const matchedKnowledge = retrieveKnowledge(`${cropName} ${question}`, cropName);

  const fertilizerLines =
    fertilizers.length > 0
      ? fertilizers
          .map((f) => {
            const rec = f as Record<string, unknown>;
            return `- ${String(rec.applicationDate ?? '')}: ${String(rec.fertilizerName ?? '')} (${String(rec.quantityValue ?? '')} ${String(rec.quantityUnit ?? '')}, method: ${String(rec.method ?? '')})`;
          })
          .join('\n')
      : 'NO fertilizer applications recorded by the farmer yet. Do NOT assume any fertilizer was applied.';

  const activityLines =
    activities.length > 0
      ? activities
          .map((a) => {
            const rec = a as Record<string, unknown>;
            return `- ${String(rec.activityDate ?? '')} [${String(rec.activityType ?? '')}]: ${String(rec.title ?? '')}${rec.notes ? ` — ${String(rec.notes).slice(0, 120)}` : ''}`;
          })
          .join('\n')
      : 'No farming activities logged yet.';

  const obsLines =
    observations.length > 0
      ? observations
          .map((o) => {
            const rec = o as Record<string, unknown>;
            return `- ${String(rec.observedAt ?? '')}: ${String(rec.possibleIdentification ?? rec.symptomNotes ?? '')} (severity: ${String(rec.severityEstimate ?? 'unknown')})`;
          })
          .join('\n')
      : 'No crop health photo observations logged yet.';

  const weatherSummary = weather
    ? `Retrieved Open-Meteo data — Temp: ${String(weather.tempC ?? 'N/A')}°C, Humidity: ${String(weather.humidityPct ?? 'N/A')}%, Rain chance today: ${String(weather.rainChancePct ?? 'N/A')}%, Wind: ${String(weather.windKmh ?? 'N/A')} km/h, Rain sum: ${String(weather.rainMm ?? 'N/A')} mm`
    : 'Live weather data NOT provided for this request. Do NOT invent weather conditions.';

  const systemInstruction = [
    'You are KRISHI, an AI-powered Crop Progress Monitoring advisor for Nepal.',
    language === 'ne'
      ? 'Write every text field in clear, simple, practical Nepali (Devanagari script).'
      : 'Write every text field in clear, simple, practical English.',
    'Mandatory rules:',
    '1. Ground every recommendation in the farmer’s actual crop record, logged fertilizer history, activities, observations, and retrieved weather data.',
    '2. NEVER assume fertilizer was applied if none is recorded. Check the dates of previous fertilizer applications to warn about repeated or excessive application.',
    '3. NEVER prescribe exact chemical pesticide brand names, mixing ratios, or precise fertilizer doses without soil test & local JTA guidance.',
    '4. NEVER fabricate weather, soil measurements, market prices, or citations.',
    '5. If important data is missing (soil type, recent watering, symptoms, variety), list concrete questions in missingInfoQuestions.',
    '6. Set recommendExpert=true for uncertain, severe, or pest/disease spread cases.',
    matchedKnowledge.length > 0
      ? `Curated Nepal references:\n${matchedKnowledge.map((k) => `- ${k.title}: ${k.content} (${k.sourceName})`).join('\n')}`
      : 'No specific curated snippet matched; use cautious agronomic principles.',
  ].join('\n');

  const userPrompt = [
    'CROP RECORD:',
    `Name: ${cropName}`,
    `Variety: ${String(crop.variety ?? 'Not specified')}`,
    `Planting Date: ${String(crop.plantingDate ?? 'Not specified')}`,
    `Days Since Planting: ${String(crop.daysSincePlanting ?? 'Unknown')}`,
    `Current Stage: ${String(crop.stageLabel ?? 'Unknown')}${crop.stageConfirmed ? ' (farmer confirmed)' : ' (estimated)'}`,
    `Estimated Harvest Date: ${String(crop.estimatedHarvestDate ?? 'Unknown')} (${String(crop.daysRemaining ?? '?')} days remaining)`,
    `Health Status: ${String(crop.healthStatus ?? 'unknown')}`,
    `Field: ${String(crop.fieldName ?? 'Not specified')} | Area: ${String(crop.areaValue ?? '?')} ${String(crop.areaUnit ?? '')}`,
    `District: ${String(crop.district ?? 'Not specified')}`,
    `Soil Type: ${String(crop.soilType ?? 'Not provided')}`,
    `Irrigation Method: ${String(crop.irrigationMethod ?? 'Not provided')}`,
    '',
    'RECORDED FERTILIZER HISTORY:',
    fertilizerLines,
    '',
    'RECENT FARMING ACTIVITIES:',
    activityLines,
    '',
    'CROP HEALTH OBSERVATIONS:',
    obsLines,
    '',
    'WEATHER:',
    weatherSummary,
    '',
    `FARMER QUESTION:\n${question || (language === 'ne' ? 'मेरो यो बालीका लागि आजको अर्को सही कदम के हो?' : 'What should I do next for this crop today?')}`,
  ].join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: TEXT_MODEL_ID,
      input: userPrompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'medium' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RECOMMENDATION_SCHEMA,
      },
      store: false,
    });

    const raw = (interaction.output_text ?? '').trim().replace(/^```json\s*/i, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const toList = (v: unknown) =>
      Array.isArray(v)
        ? v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((x) => x.trim().slice(0, 300)).slice(0, 5)
        : [];

    const recommendation = {
      recommendedAction: typeof parsed.recommendedAction === 'string' ? parsed.recommendedAction.slice(0, 400) : '',
      reason: typeof parsed.reason === 'string' ? parsed.reason.slice(0, 800) : '',
      timing: typeof parsed.timing === 'string' ? parsed.timing.slice(0, 160) : '',
      priority: ['low', 'medium', 'high', 'urgent'].includes(String(parsed.priority)) ? String(parsed.priority) : 'medium',
      cropStage: typeof parsed.cropStage === 'string' ? parsed.cropStage.slice(0, 80) : String(crop.stageLabel ?? ''),
      supportingInfo: typeof parsed.supportingInfo === 'string' ? parsed.supportingInfo.slice(0, 600) : '',
      uncertaintyLevel: ['low', 'moderate', 'high'].includes(String(parsed.uncertaintyLevel)) ? String(parsed.uncertaintyLevel) : 'moderate',
      uncertaintyNote: typeof parsed.uncertaintyNote === 'string' ? parsed.uncertaintyNote.slice(0, 400) : '',
      missingInfoQuestions: toList(parsed.missingInfoQuestions),
      precautions: toList(parsed.precautions),
      recommendExpert: Boolean(parsed.recommendExpert),
      category: ['general', 'fertilizer', 'irrigation', 'weather', 'health', 'harvest'].includes(String(parsed.category))
        ? String(parsed.category)
        : 'general',
    };

    res.json({ recommendation });
  } catch (err) {
    const { status, message: errMsg } = formatAiError(err);
    res.status(status).json({ error: errMsg });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // Real-time Gemini Live API WebSocket bridge (/api/live)
  const wss = new WebSocketServer({ server, path: '/api/live' });

  wss.on('connection', (clientWs) => {
    let closed = false;
    let sessionRef: Awaited<ReturnType<NonNullable<typeof liveAi>['live']['connect']>> | null = null;
    let connecting = false;

    const sendJson = (payload: unknown) => {
      if (!closed && clientWs.readyState === 1) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const closeSession = () => {
      if (sessionRef) {
        try {
          sessionRef.close();
        } catch {
          // ignore close errors
        }
        sessionRef = null;
      }
    };

    clientWs.on('message', async (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      if (msg.type === 'end') {
        closeSession();
        return;
      }

      if (msg.type === 'start') {
        if (!liveAi) {
          sendJson({
            type: 'error',
            error: 'GEMINI_API_KEY is not configured on the server. Set it in Settings > Secrets.',
          });
          return;
        }
        if (connecting || sessionRef) return;
        connecting = true;

        const language: 'ne' | 'en' = msg.language === 'en' ? 'en' : 'ne';
        const contextObj = msg.context as Record<string, unknown> | undefined;
        const cropHint = typeof contextObj?.cropName === 'string' ? contextObj.cropName : undefined;
        const matched = retrieveKnowledge(cropHint ?? '', cropHint);
        const systemInstruction = buildLiveVoiceInstruction(
          language,
          buildContextSummary(contextObj),
          matched
        );

        try {
          const session = await liveAi.live.connect({
            model: LIVE_MODEL_ID,
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                sendJson({ type: 'ready', model: LIVE_MODEL_ID });
              },
              onmessage: (liveMsg: LiveServerMessage) => {
                const content = liveMsg.serverContent;
                if (content?.inputTranscription?.text) {
                  sendJson({ type: 'inputTranscript', text: content.inputTranscription.text });
                }
                if (content?.outputTranscription?.text) {
                  sendJson({ type: 'outputTranscript', text: content.outputTranscription.text });
                }
                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendJson({ type: 'audio', data: part.inlineData.data });
                  }
                }
                if (content?.interrupted) {
                  sendJson({ type: 'interrupted' });
                }
                if (content?.turnComplete) {
                  sendJson({ type: 'turnComplete' });
                }
              },
              onerror: (err: unknown) => {
                const formatted = formatAiError(err);
                sendJson({ type: 'error', error: formatted.message });
              },
              onclose: () => {
                if (!closed) {
                  sendJson({ type: 'closed' });
                }
                sessionRef = null;
              },
            },
          });

          if (closed) {
            session.close();
          } else {
            sessionRef = session;
          }
        } catch (err) {
          const formatted = formatAiError(err);
          sendJson({ type: 'error', error: formatted.message });
        } finally {
          connecting = false;
        }
        return;
      }

      if (!sessionRef) return;

      if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length > 0 && msg.data.length < 200000) {
        try {
          sessionRef.sendRealtimeInput({
            audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
          });
        } catch {
          // ignore transient send error after close
        }
        return;
      }

      if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
        try {
          sessionRef.sendRealtimeInput({ text: msg.text.trim().slice(0, 1500) });
        } catch {
          sendJson({ type: 'error', error: 'Unable to send message to the live AI session.' });
        }
        return;
      }

      if (
        msg.type === 'image' &&
        typeof msg.data === 'string' &&
        typeof msg.mimeType === 'string' &&
        ALLOWED_IMAGE_MIMES.has(msg.mimeType.toLowerCase()) &&
        msg.data.length < 1500000
      ) {
        try {
          sessionRef.sendRealtimeInput({
            video: { data: msg.data, mimeType: msg.mimeType.toLowerCase() },
          });
        } catch {
          // ignore transient video frame error
        }
      }
    });

    clientWs.on('close', () => {
      closed = true;
      closeSession();
    });

    clientWs.on('error', () => {
      closed = true;
      closeSession();
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Krishi server running on http://localhost:${PORT} (SSE + Live WS enabled)`);
  });
}

startServer();
