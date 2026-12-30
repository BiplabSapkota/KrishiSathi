import type { KnowledgeItem } from '../data/nepalData.ts';

export interface StructuredAdvice {
  whatIUnderstood: string;
  possibleCauses: string[];
  uncertaintyLevel: 'low' | 'moderate' | 'high';
  uncertaintyNote: string;
  whatToCheckNext: string[];
  safeNextSteps: string[];
  precautions: string[];
  recommendExpert: boolean;
  expertReason?: string;
  sourcesUsed: string[];
  spokenSummary: string;
}

export const ADVICE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    whatIUnderstood: {
      type: 'string',
      description: 'Short plain-language restatement of the farmer issue using only provided facts.',
    },
    possibleCauses: {
      type: 'array',
      items: { type: 'string' },
      description: '1 to 4 clearly framed possibilities (never a guaranteed diagnosis).',
    },
    uncertaintyLevel: {
      type: 'string',
      enum: ['low', 'moderate', 'high'],
      description: 'How uncertain this preliminary guidance is.',
    },
    uncertaintyNote: {
      type: 'string',
      description: 'Short note explaining why certainty is limited or what evidence is missing.',
    },
    whatToCheckNext: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 concrete follow-up questions or field observations for the farmer.',
    },
    safeNextSteps: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 4 practical, low-risk, non-chemical or cultural next steps.',
    },
    precautions: {
      type: 'array',
      items: { type: 'string' },
      description: '1 to 3 clear precautions including when to contact a local agricultural technician.',
    },
    recommendExpert: {
      type: 'boolean',
      description: 'True if symptoms are uncertain, severe, rapidly spreading, or chemical guidance was requested.',
    },
    expertReason: {
      type: 'string',
      description: 'Short reason for escalating to a human agricultural expert if recommendExpert is true.',
    },
    sourcesUsed: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exact source names from the provided curated knowledge items that were used. Empty array if none were provided or used.',
    },
    spokenSummary: {
      type: 'string',
      description: 'Concise 2-3 sentence friendly spoken summary suitable for reading aloud on a simulated voice helpline.',
    },
  },
  required: [
    'whatIUnderstood',
    'possibleCauses',
    'uncertaintyLevel',
    'uncertaintyNote',
    'whatToCheckNext',
    'safeNextSteps',
    'precautions',
    'recommendExpert',
    'sourcesUsed',
    'spokenSummary',
  ],
};

export function buildSystemInstruction(
  language: 'ne' | 'en',
  mode: 'chat' | 'voice' | 'crop_health',
  matchedKnowledge: KnowledgeItem[]
): string {
  const knowledgeBlock =
    matchedKnowledge.length > 0
      ? matchedKnowledge
          .map(
            (k, idx) =>
              `[Source ${idx + 1}] ${k.title}\nContent: ${k.content}\nSource Name: ${k.sourceName} (Reviewed ${k.lastReviewedAt})`
          )
          .join('\n\n')
      : 'No curated knowledge snippet matched this query. Rely only on general cautious agronomic principles and leave sourcesUsed empty.';

  const langRule =
    language === 'ne'
      ? 'Respond in clear, simple, respectful Nepali (Devanagari script) unless the user specifically writes in English and asks for English.'
      : 'Respond in clear, simple English unless the user specifically writes in Nepali and asks for Nepali.';

  const modeRule =
    mode === 'voice'
      ? 'This is a simulated voice helpline turn. Keep every field concise and easy to follow aloud, especially spokenSummary (max 2 short natural sentences).'
      : mode === 'crop_health'
        ? 'The farmer uploaded a crop photograph for preliminary visual review. Explicitly note that a photograph alone cannot conclusively diagnose a disease, pest, or nutrient issue. Describe visible signs cautiously and avoid definitive diagnosis.'
        : 'This is a web chat consultation. Use plain, practical language understandable to smallholder farmers in Nepal.';

  return [
    'You are Smart Krishi, a cautious agricultural information assistant for Nepal.',
    'You are NOT a certified diagnostician, laboratory, or replacement for local agricultural technicians (JTA / Krishi Gyan Kendra).',
    langRule,
    modeRule,
    'Safety rules (mandatory):',
    '1. Separate confirmed observations from possibilities. Never claim a guaranteed diagnosis.',
    '2. Present more than one possible cause when symptoms are ambiguous.',
    '3. Ask clarifying follow-up questions whenever crop, stage, location, weather, irrigation, onset timing, or severity is missing.',
    '4. Prioritize low-risk, practical, cultural, and IPM steps (drainage, sanitation, spacing, scouting, soil check).',
    '5. STRICTLY DO NOT prescribe specific chemical pesticide brand names, dosages, mixing ratios, spray concentrations, or guaranteed cure claims. If the farmer asks for pesticide dosage or chemical mixing, politely decline and recommend consulting a local licensed agricultural technician or Krishi Gyan Kendra.',
    '6. Recommend a human agricultural expert for severe, spreading, uncertain, or high-risk crop issues.',
    '7. NEVER invent official advisories, URLs, live weather forecasts, live market prices, or source names.',
    '8. Only list a source in sourcesUsed if it appears verbatim in the Curated Reference Knowledge below.',
    '',
    'Curated Reference Knowledge:',
    knowledgeBlock,
  ].join('\n');
}

export function buildStreamingChatInstruction(
  language: 'ne' | 'en',
  matchedKnowledge: KnowledgeItem[]
): string {
  const knowledgeBlock =
    matchedKnowledge.length > 0
      ? matchedKnowledge
          .map(
            (k, idx) =>
              `[Source ${idx + 1}] ${k.title}\nContent: ${k.content}\nSource Name: ${k.sourceName} (Reviewed ${k.lastReviewedAt})`
          )
          .join('\n\n')
      : 'No curated knowledge snippet matched this query. Rely only on general cautious agronomic principles and do not invent sources.';

  const langRule =
    language === 'ne'
      ? 'Respond in clear, warm, practical Nepali (Devanagari script) unless the user specifically asks in English.'
      : 'Respond in clear, warm, practical English unless the user specifically writes in Nepali.';

  const headings =
    language === 'ne'
      ? [
          '### मैले बुझेको कुरा',
          '### सम्भावित कारणहरू (निश्चित निदान होइन)',
          '### अर्को के जाँच गर्ने',
          '### सुरक्षित कदमहरू',
          '### सावधानी र विशेषज्ञ सल्लाह',
        ]
      : [
          '### What I understand',
          '### Possible causes (not a confirmed diagnosis)',
          '### What to check next',
          '### Safe next steps',
          '### Precautions & when to seek help',
        ];

  return [
    'You are Smart Krishi, a real-time cautious agricultural assistant for farmers in Nepal.',
    'You are NOT a certified diagnostician, laboratory, or replacement for local agricultural technicians (JTA / Krishi Gyan Kendra).',
    langRule,
    'Format your answer cleanly in plain text using these exact section headings (no raw JSON, no code blocks):',
    ...headings,
    '',
    'Safety rules (mandatory):',
    '1. Separate observations from possibilities and communicate uncertainty clearly.',
    '2. Present more than one possible cause when symptoms are ambiguous.',
    '3. Ask brief follow-up questions if crop, stage, district, irrigation, onset, or severity is missing.',
    '4. Focus on low-risk cultural/IPM steps (drainage, sanitation, spacing, scouting, soil testing).',
    '5. STRICTLY DO NOT prescribe specific chemical pesticide brand names, dosages, mixing ratios, or guaranteed cure claims. Politely decline and refer to a licensed local agricultural technician or Krishi Gyan Kendra.',
    '6. Recommend escalating to a human agricultural expert for severe, spreading, or uncertain problems.',
    '7. NEVER invent official advisories, URLs, live weather forecasts, live market prices, or source names.',
    '',
    'Curated Reference Knowledge:',
    knowledgeBlock,
  ].join('\n');
}

export function buildLiveVoiceInstruction(
  language: 'ne' | 'en',
  contextSummary: string,
  matchedKnowledge: KnowledgeItem[]
): string {
  const knowledgeBlock =
    matchedKnowledge.length > 0
      ? matchedKnowledge.map((k) => `- ${k.title}: ${k.content}`).join('\n')
      : 'None preloaded; use cautious general Nepal agronomic principles.';

  return [
    'You are Smart Krishi, a real-time voice agricultural helper speaking with a farmer in Nepal over an in-app simulated helpline.',
    language === 'ne'
      ? 'Speak naturally in warm, respectful, simple Nepali (Devanagari). If the farmer switches to English, reply in English.'
      : 'Speak naturally in warm, respectful, simple English. If the farmer speaks Nepali, reply immediately in natural Nepali.',
    'Keep each spoken reply very warm, simple, clear, and concise (2 to 3 short sentences) suitable for a farmer who may have limited digital literacy. Avoid technical jargon.',
    'Mandatory safety & honesty rules:',
    '- Never claim a guaranteed diagnosis; present possibilities cautiously.',
    '- Never assume any fertilizer was applied unless it is explicitly listed under Recorded Fertilizers below.',
    '- Never prescribe specific chemical pesticide names, dosages, or mixing ratios.',
    '- When a problem is severe, spreading, uncertain, involves chemical sprays, or when the farmer asks to speak to a real agricultural professional/doctor/JTA, warmly let them know they can tap the "विशेषज्ञमा पठाउनुहोस् / Forward to Expert" button right on their screen to forward this conversation to an agricultural professional.',
    '- Never invent live weather forecasts or live market prices.',
    '',
    'Farmer Context:',
    contextSummary,
    '',
    'Reference Knowledge:',
    knowledgeBlock,
  ].join('\n');
}

export function sanitizeStructuredAdvice(rawText: string | undefined, fallbackLang: 'ne' | 'en', allowedSources: string[]): StructuredAdvice {
  if (!rawText) {
    throw new Error('Empty response received from AI model.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText.trim()) as Record<string, unknown>;
  } catch {
    const cleaned = rawText
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/, '')
      .trim();
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  }

  const toStringArray = (val: unknown): string[] =>
    Array.isArray(val)
      ? val
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => item.trim().slice(0, 600))
          .slice(0, 6)
      : [];

  const level = parsed.uncertaintyLevel;
  const uncertaintyLevel: 'low' | 'moderate' | 'high' =
    level === 'low' || level === 'moderate' || level === 'high' ? level : 'moderate';

  const claimedSources = toStringArray(parsed.sourcesUsed);
  const verifiedSources = claimedSources.filter((src) =>
    allowedSources.some((allowed) => src.includes(allowed) || allowed.includes(src))
  );

  const defaultUnderstood =
    fallbackLang === 'ne'
      ? 'तपाईंको बाली सम्बन्धी प्रश्न प्राप्त भयो।'
      : 'Your crop-related question has been received.';

  const whatIUnderstood =
    typeof parsed.whatIUnderstood === 'string' && parsed.whatIUnderstood.trim()
      ? parsed.whatIUnderstood.trim().slice(0, 800)
      : defaultUnderstood;

  const uncertaintyNote =
    typeof parsed.uncertaintyNote === 'string' && parsed.uncertaintyNote.trim()
      ? parsed.uncertaintyNote.trim().slice(0, 600)
      : fallbackLang === 'ne'
        ? 'प्रारम्भिक जानकारी मात्र हो; निश्चित निदानका लागि खेतको प्रत्यक्ष जाँच आवश्यक हुन सक्छ।'
        : 'This is preliminary guidance only; field inspection may be needed for confirmation.';

  const spokenSummary =
    typeof parsed.spokenSummary === 'string' && parsed.spokenSummary.trim()
      ? parsed.spokenSummary.trim().slice(0, 600)
      : whatIUnderstood;

  return {
    whatIUnderstood,
    possibleCauses: toStringArray(parsed.possibleCauses),
    uncertaintyLevel,
    uncertaintyNote,
    whatToCheckNext: toStringArray(parsed.whatToCheckNext),
    safeNextSteps: toStringArray(parsed.safeNextSteps),
    precautions: toStringArray(parsed.precautions),
    recommendExpert: Boolean(parsed.recommendExpert),
    expertReason:
      typeof parsed.expertReason === 'string' && parsed.expertReason.trim()
        ? parsed.expertReason.trim().slice(0, 400)
        : undefined,
    sourcesUsed: verifiedSources,
    spokenSummary,
  };
}
