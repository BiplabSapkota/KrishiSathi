import type {
  ConversationChannel,
  Language,
  LiveMarketPayload,
  StructuredAdvice,
  WeatherPayload,
} from '../types/smartKrishi';

export interface FarmAiContext {
  farmerName?: string;
  district?: string;
  municipality?: string;
  farmName?: string;
  areaSummary?: string;
  irrigation?: string;
  farmingType?: string;
  cropName?: string;
  cropVariety?: string;
  cropStage?: string;
  plantingDate?: string;
  daysSincePlanting?: number;
  recentFertilizers?: string;
  recentActivities?: string;
}

export interface AiAdviceResponse {
  advice: StructuredAdvice;
  matchedKnowledge: Array<{
    id: string;
    title: string;
    sourceName: string;
    lastReviewedAt: string;
  }>;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  let payload: Record<string, unknown> = {};
  try {
    payload = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new Error(`Server error (${res.status}).`);
  }
  if (!res.ok) {
    throw new Error(
      typeof payload.error === 'string' ? payload.error : `Request failed (${res.status}).`
    );
  }
  return payload as unknown as T;
}

export async function requestAiChat(params: {
  message: string;
  language: Language;
  channel: ConversationChannel;
  context?: FarmAiContext;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
}): Promise<AiAdviceResponse> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow<AiAdviceResponse>(res);
}

export async function requestCropHealthAnalysis(params: {
  cropName: string;
  symptoms: string;
  onset: string;
  imageBase64: string;
  mimeType: string;
  language: Language;
  context?: FarmAiContext;
}): Promise<AiAdviceResponse> {
  const res = await fetch('/api/ai/crop-health', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow<AiAdviceResponse>(res);
}

export async function fetchLiveWeather(districtSlug: string): Promise<WeatherPayload> {
  const res = await fetch(`/api/weather?district=${encodeURIComponent(districtSlug)}`);
  return parseJsonOrThrow<WeatherPayload>(res);
}

export async function fetchLiveMarketPrices(lang: Language): Promise<LiveMarketPayload> {
  const res = await fetch(`/api/market?lang=${encodeURIComponent(lang)}`);
  return parseJsonOrThrow<LiveMarketPayload>(res);
}

export interface CropRecommendationRequest {
  language: Language;
  question: string;
  crop: {
    cropName: string;
    variety?: string;
    plantingDate: string;
    daysSincePlanting: number;
    stageLabel: string;
    stageConfirmed?: boolean;
    estimatedHarvestDate: string;
    daysRemaining: number;
    healthStatus: string;
    fieldName: string;
    areaValue: number;
    areaUnit: string;
    district?: string;
    soilType?: string;
    irrigationMethod?: string;
  };
  fertilizers: Array<{
    applicationDate: string;
    fertilizerName: string;
    quantityValue: number;
    quantityUnit: string;
    method: string;
  }>;
  activities: Array<{
    activityDate: string;
    activityType: string;
    title: string;
    notes?: string;
  }>;
  observations: Array<{
    observedAt: string;
    symptomNotes?: string;
    possibleIdentification?: string;
    severityEstimate: string;
  }>;
  weather?: {
    tempC?: number;
    humidityPct?: number;
    rainChancePct?: number;
    windKmh?: number;
    rainMm?: number;
  } | null;
}

export async function requestCropRecommendation(
  params: CropRecommendationRequest
): Promise<{
  recommendation: {
    recommendedAction: string;
    reason: string;
    timing: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    cropStage: string;
    supportingInfo: string;
    uncertaintyLevel: 'low' | 'moderate' | 'high';
    uncertaintyNote: string;
    missingInfoQuestions: string[];
    precautions: string[];
    recommendExpert: boolean;
    category: 'general' | 'fertilizer' | 'irrigation' | 'weather' | 'health' | 'harvest';
  };
}> {
  const res = await fetch('/api/ai/recommend', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow(res);
}

export interface StreamCallbacks {
  onMeta?: (sources: Array<{ id: string; title: string; sourceName: string; lastReviewedAt: string }>) => void;
  onDelta: (text: string) => void;
  onDone: () => void;
  onError: (error: string) => void;
}

export async function streamAiChat(
  params: {
    message: string;
    language: Language;
    context?: FarmAiContext;
    history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  },
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const res = await fetch('/api/ai/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
    signal,
  });

  if (!res.ok) {
    let errText = `Server error (${res.status}).`;
    try {
      const payload = (await res.json()) as { error?: string };
      if (payload.error) errText = payload.error;
    } catch {
      // ignore parse failure
    }
    callbacks.onError(errText);
    return;
  }

  if (!res.body) {
    callbacks.onError('Streaming response body unavailable.');
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const processBlock = (block: string) => {
    const lines = block.split('\n');
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length === 0) return;
    const raw = dataLines.join('\n');
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    if (eventName === 'meta' && Array.isArray(parsed.sources)) {
      callbacks.onMeta?.(
        parsed.sources as Array<{ id: string; title: string; sourceName: string; lastReviewedAt: string }>
      );
    } else if (eventName === 'delta' && typeof parsed.text === 'string') {
      callbacks.onDelta(parsed.text);
    } else if (eventName === 'error' && typeof parsed.error === 'string') {
      callbacks.onError(parsed.error);
    } else if (eventName === 'done') {
      callbacks.onDone();
    }
  };

  let finished = false;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';
      for (const block of blocks) {
        if (block.trim()) {
          processBlock(block);
          if (block.startsWith('event: done') || block.startsWith('event: error')) {
            finished = true;
          }
        }
      }
    }
    if (buffer.trim()) {
      processBlock(buffer);
    }
    if (!finished) {
      callbacks.onDone();
    }
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') return;
    callbacks.onError(err instanceof Error ? err.message : 'Connection interrupted during streaming.');
  }
}
