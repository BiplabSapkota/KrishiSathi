export type Language = 'ne' | 'en';
export type AreaUnit = 'ropani' | 'bigha' | 'hectare';
export type IrrigationMethod = 'canal' | 'rainfed' | 'drip' | 'borewell' | 'river' | 'none';
export type FarmingType = 'subsistence' | 'commercial' | 'mixed' | 'organic';

export type KrishiRoute =
  | 'dashboard'
  | 'voice'
  | 'crops'
  | 'activities'
  | 'advisor'
  | 'weather'
  | 'market'
  | 'expert'
  | 'analytics'
  | 'profile';

export type CropHealthStatus = 'healthy' | 'watch' | 'at_risk' | 'unknown';
export type CropStatus = 'active' | 'harvested' | 'archived';

export type ActivityType =
  | 'fertilizer'
  | 'irrigation'
  | 'pesticide'
  | 'weeding'
  | 'pruning'
  | 'disease_obs'
  | 'pest_obs'
  | 'soil_test'
  | 'other';

export type FertilizerUnit = 'kg' | 'g' | 'liter' | 'ml' | 'bag' | 'doko';
export type FertilizerMethod =
  | 'basal'
  | 'top_dressing'
  | 'foliar'
  | 'fertigation'
  | 'compost_mix'
  | 'other';

export type RecommendationCategory =
  | 'general'
  | 'fertilizer'
  | 'irrigation'
  | 'weather'
  | 'health'
  | 'harvest';

export type RecommendationPriority = 'low' | 'medium' | 'high' | 'urgent';
export type RecommendationStatus = 'pending' | 'accepted' | 'postponed' | 'dismissed';
export type UncertaintyLevel = 'low' | 'moderate' | 'high';

export type NotificationType =
  | 'fertilizer'
  | 'irrigation'
  | 'weather'
  | 'health'
  | 'harvest'
  | 'expert';

export type NotificationStatus = 'unread' | 'completed' | 'dismissed';
export type ConsultationStatus = 'pending' | 'under_review' | 'resolved';

export interface UserProfile {
  uid: string;
  name: string;
  email?: string;
  phone?: string;
  districtSlug: string;
  municipality?: string;
  ward?: string;
  preferredLanguage: Language;
  farmSizeValue?: number;
  defaultUnit: AreaUnit;
  experienceYears?: number;
  farmingType?: FarmingType;
  mainInterests?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface FarmRecord {
  id: string;
  ownerId: string;
  name: string;
  districtSlug: string;
  municipality?: string;
  ward?: string;
  totalArea: number;
  areaUnit: AreaUnit;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FieldRecord {
  id: string;
  ownerId: string;
  farmId: string;
  name: string;
  areaValue: number;
  areaUnit: AreaUnit;
  locationNote?: string;
  soilType?: string;
  irrigationType: IrrigationMethod;
  createdAt?: string;
  updatedAt?: string;
}

export interface CropRecordV2 {
  id: string;
  ownerId: string;
  farmId?: string;
  fieldId?: string;
  fieldName: string;
  cropType: string;
  cropName: string;
  variety?: string;
  plantingDate: string; // YYYY-MM-DD
  expectedDurationDays: number;
  estimatedHarvestDate?: string;
  estimatedHarvestRangeEnd?: string;
  estimatedYieldKg?: number;
  stageId: string;
  stageConfirmed?: boolean;
  healthStatus: CropHealthStatus;
  seedQuantity?: string;
  initialFertilizer?: string;
  soilType?: string;
  irrigationMethod: IrrigationMethod;
  areaValue: number;
  areaUnit: AreaUnit;
  districtSlug?: string;
  locationLabel?: string;
  photoUrl?: string;
  notes?: string;
  harvestConfirmed?: boolean;
  harvestChecklist?: string[];
  status: CropStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface CropActivityRecord {
  id: string;
  ownerId: string;
  cropId: string;
  activityType: ActivityType;
  title: string;
  activityDate: string; // YYYY-MM-DD
  summary?: string;
  severity?: 'none' | 'low' | 'moderate' | 'high';
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FertilizerRecord {
  id: string;
  ownerId: string;
  cropId: string;
  fertilizerName: string;
  quantityValue: number;
  quantityUnit: FertilizerUnit;
  applicationDate: string; // YYYY-MM-DD
  method: FertilizerMethod;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CropObservationRecord {
  id: string;
  ownerId: string;
  cropId: string;
  cropName: string;
  symptomNotes?: string;
  possibleIdentification?: string;
  visualSymptoms?: string[];
  severityEstimate: 'low' | 'moderate' | 'high' | 'unknown';
  suggestedNextSteps?: string[];
  expertRecommended: boolean;
  uncertaintyNote?: string;
  photoUrl?: string;
  observedAt: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AiRecommendationRecord {
  id: string;
  ownerId: string;
  cropId: string;
  category: RecommendationCategory;
  recommendedAction: string;
  reason: string;
  timing?: string;
  priority: RecommendationPriority;
  cropStage?: string;
  supportingInfo?: string;
  uncertaintyLevel: UncertaintyLevel;
  status: RecommendationStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface WeatherSnapshotRecord {
  id: string;
  ownerId: string;
  districtSlug: string;
  temperatureC: number;
  humidityPct: number;
  rainMm?: number;
  rainChancePct?: number;
  windKmh?: number;
  weatherCode?: number;
  source: string;
  recordedAt: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MarketPriceRecord {
  id: string;
  ownerId: string;
  commodity: string;
  marketName: string;
  unit: string;
  minPrice?: number;
  maxPrice?: number;
  avgPrice: number;
  priceDate: string;
  sourceType: 'live' | 'delayed' | 'manual';
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExpertConsultationRecord {
  id: string;
  ownerId: string;
  cropId?: string;
  cropName: string;
  farmerName: string;
  districtSlug: string;
  title: string;
  symptoms: string;
  preliminaryAiSummary?: string;
  photoUrl?: string;
  status: ConsultationStatus;
  expertName?: string;
  expertResponse?: string;
  isDemoExpert?: boolean;
  expertRespondedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface KrishiNotificationRecord {
  id: string;
  ownerId: string;
  cropId?: string;
  type: NotificationType;
  title: string;
  body?: string;
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  status: NotificationStatus;
  dedupeKey?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StructuredAdvisorOutput {
  recommendedAction: string;
  reason: string;
  timing: string;
  priority: RecommendationPriority;
  cropStage: string;
  supportingInfo: string;
  uncertaintyLevel: UncertaintyLevel;
  uncertaintyNote: string;
  missingInfoQuestions: string[];
  precautions: string[];
  recommendExpert: boolean;
  category: RecommendationCategory;
}
