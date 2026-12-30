export type Language = 'ne' | 'en';
export type UserRole = 'farmer' | 'expert';
export type PageRoute =
  | 'dashboard'
  | 'assistant'
  | 'voice'
  | 'farm'
  | 'crop-health'
  | 'weather'
  | 'market'
  | 'mentorship'
  | 'expert';

export type AreaUnit = 'ropani' | 'bigha' | 'hectare';
export type ConversationChannel = 'web_chat' | 'voice_helpline';
export type CaseStatus = 'pending' | 'assigned' | 'under_review' | 'resolved' | 'escalated';

export type VoiceCallState =
  | 'idle'
  | 'incoming'
  | 'connecting'
  | 'active'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'ended'
  | 'error';

export interface FarmerProfile {
  id: string;
  name: string;
  phoneNote: string;
  districtSlug: string;
  municipality: string;
  locality: string;
  preferredLanguage: Language;
  defaultUnit: AreaUnit;
  farmingType: 'subsistence' | 'commercial' | 'mixed' | 'organic';
  irrigationSummary: string;
  updatedAt: string;
}

export interface FarmPlot {
  id: string;
  name: string;
  districtSlug: string;
  municipality: string;
  areaValue: number;
  areaUnit: AreaUnit;
  irrigationType: 'canal' | 'rainfed' | 'drip' | 'borewell' | 'river' | 'none';
  farmingMethod: 'conventional' | 'organic' | 'mixed' | 'tunnel';
  notes: string;
  createdAt: string;
}

export interface CropRecord {
  id: string;
  farmId: string;
  cropName: string;
  variety: string;
  plantingDate: string;
  stage: 'seedling' | 'vegetative' | 'flowering' | 'fruiting' | 'harvest' | 'post_harvest';
  notes: string;
  createdAt: string;
}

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

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  channel: ConversationChannel;
  text: string;
  advice?: StructuredAdvice;
  sources?: string[];
  streaming?: boolean;
  createdAt: string;
  isTranscript?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  channel: ConversationChannel;
  farmId?: string;
  cropId?: string;
  cropLabel?: string;
  callDurationSec?: number;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
}

export interface ExpertCase {
  id: string;
  farmerName: string;
  districtSlug: string;
  municipality: string;
  farmSummary: string;
  cropName: string;
  title: string;
  description: string;
  symptoms: string;
  preliminaryAiSummary?: string;
  sharedTranscript?: string;
  shareConversationConsent: boolean;
  thumbnailDataUrl?: string;
  callbackRequested: boolean;
  callbackNote?: string;
  status: CaseStatus;
  expertName?: string;
  expertResponse?: string;
  expertRespondedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WeatherDistrict {
  slug: string;
  nameNe: string;
  nameEn: string;
  provinceNe: string;
  provinceEn: string;
  lat: number;
  lon: number;
  elevationM: number;
}

export interface WeatherPayload {
  district: WeatherDistrict;
  source: string;
  sourceUrl: string;
  timezone: string;
  updatedAt: string;
  current: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    precipitation?: number;
    weather_code?: number;
    wind_speed_10m?: number;
  } | null;
  daily: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_probability_max?: number[];
    precipitation_sum?: number[];
    sunrise?: string[];
    sunset?: string[];
  } | null;
  next12Hours: Array<{
    time: string;
    temperature: number | null;
    humidity: number | null;
    rainChance: number | null;
  }>;
}

export type LiveMarketCategory = 'vegetable' | 'greens' | 'fruit' | 'spice' | 'mushroom' | 'fish' | 'other';

export interface LiveMarketItem {
  id: string;
  commodity: string;
  unit: string;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
  category: LiveMarketCategory;
}

export interface LiveMarketPayload {
  source: string;
  sourceUrl: string;
  marketNameNe: string;
  marketNameEn: string;
  priceDate: string;
  updatedAt: string;
  language: 'ne' | 'en';
  items: LiveMarketItem[];
}

export interface MarketItem {
  id: string;
  commodityNe: string;
  commodityEn: string;
  category: 'vegetable' | 'grain' | 'fruit' | 'spice';
  marketNe: string;
  marketEn: string;
  unitNe: string;
  unitEn: string;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
}

export interface EscalationDraft {
  cropName: string;
  title: string;
  description: string;
  symptoms: string;
  preliminaryAiSummary?: string;
  sharedTranscript?: string;
  thumbnailDataUrl?: string;
}
