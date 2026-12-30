import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  AiRecommendationRecord,
  CropActivityRecord,
  CropObservationRecord,
  CropRecordV2,
  ExpertConsultationRecord,
  FarmRecord,
  FertilizerRecord,
  FieldRecord,
  KrishiNotificationRecord,
  MarketPriceRecord,
  UserProfile,
  WeatherSnapshotRecord,
} from '../types/krishi';
import { db, handleFirestoreError, OperationType } from './firebase';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function toIso(val: unknown): string | undefined {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return undefined;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function clampStr(val: string | undefined, max: number): string | undefined {
  if (val === undefined) return undefined;
  return val.trim().slice(0, max);
}

// ---------- Users ----------
export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      ...(d as UserProfile),
      createdAt: toIso(d.createdAt),
      updatedAt: toIso(d.updatedAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function upsertUserProfile(
  uid: string,
  profile: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}`;
  const clean = stripUndefined({
    uid,
    name: clampStr(profile.name, 100) || 'Farmer',
    email: clampStr(profile.email, 160),
    phone: clampStr(profile.phone, 40),
    districtSlug: clampStr(profile.districtSlug, 64) || 'kathmandu',
    municipality: clampStr(profile.municipality, 100),
    ward: clampStr(profile.ward, 20),
    preferredLanguage: profile.preferredLanguage,
    farmSizeValue: typeof profile.farmSizeValue === 'number' ? Math.max(0, profile.farmSizeValue) : undefined,
    defaultUnit: profile.defaultUnit,
    experienceYears:
      typeof profile.experienceYears === 'number'
        ? Math.max(0, Math.min(100, profile.experienceYears))
        : undefined,
    farmingType: profile.farmingType,
    mainInterests: profile.mainInterests?.slice(0, 10).map((s) => s.slice(0, 60)),
    updatedAt: serverTimestamp(),
    ...(isNew ? { createdAt: serverTimestamp() } : {}),
  });
  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid), clean);
    } else {
      await updateDoc(doc(db, 'users', uid), clean);
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

// ---------- Generic Owner-Scoped List Helper ----------
async function listOwned<T extends { id: string }>(
  colName: string,
  uid: string,
  maxItems = 100
): Promise<T[]> {
  try {
    const q = query(collection(db, colName), where('ownerId', '==', uid), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        ...(data as Omit<T, 'id'>),
        id: docSnap.id,
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      } as unknown as T;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

export const fetchFarms = (uid: string) => listOwned<FarmRecord>('farms', uid, 50);
export const fetchFields = (uid: string) => listOwned<FieldRecord>('fields', uid, 80);
export const fetchCrops = (uid: string) => listOwned<CropRecordV2>('crops', uid, 100);
export const fetchActivities = (uid: string) => listOwned<CropActivityRecord>('cropActivities', uid, 200);
export const fetchFertilizers = (uid: string) => listOwned<FertilizerRecord>('fertilizerRecords', uid, 200);
export const fetchObservations = (uid: string) => listOwned<CropObservationRecord>('cropObservations', uid, 100);
export const fetchRecommendations = (uid: string) =>
  listOwned<AiRecommendationRecord>('aiRecommendations', uid, 120);
export const fetchWeatherRecords = (uid: string) => listOwned<WeatherSnapshotRecord>('weatherRecords', uid, 60);
export const fetchMarketRecords = (uid: string) => listOwned<MarketPriceRecord>('marketPrices', uid, 100);
export const fetchConsultations = (uid: string) =>
  listOwned<ExpertConsultationRecord>('expertConsultations', uid, 80);
export const fetchNotifications = (uid: string) =>
  listOwned<KrishiNotificationRecord>('notifications', uid, 100);

// ---------- Farms ----------
export async function createFarm(
  uid: string,
  payload: Omit<FarmRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('farm');
  try {
    await setDoc(
      doc(db, 'farms', id),
      stripUndefined({
        ownerId: uid,
        name: clampStr(payload.name, 100) || 'My Farm',
        districtSlug: clampStr(payload.districtSlug, 64) || 'kathmandu',
        municipality: clampStr(payload.municipality, 100),
        ward: clampStr(payload.ward, 20),
        totalArea: Math.max(0, Number(payload.totalArea) || 0),
        areaUnit: payload.areaUnit,
        notes: clampStr(payload.notes, 600),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `farms/${id}`);
  }
}

export async function deleteFarm(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'farms', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `farms/${id}`);
  }
}

// ---------- Fields ----------
export async function createField(
  uid: string,
  payload: Omit<FieldRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('field');
  try {
    await setDoc(
      doc(db, 'fields', id),
      stripUndefined({
        ownerId: uid,
        farmId: payload.farmId,
        name: clampStr(payload.name, 100) || 'Field',
        areaValue: Math.max(0, Number(payload.areaValue) || 0),
        areaUnit: payload.areaUnit,
        locationNote: clampStr(payload.locationNote, 200),
        soilType: clampStr(payload.soilType, 80),
        irrigationType: payload.irrigationType,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `fields/${id}`);
  }
}

export async function deleteField(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'fields', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `fields/${id}`);
  }
}

// ---------- Crops ----------
export async function createCrop(
  uid: string,
  payload: Omit<CropRecordV2, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('crop');
  try {
    await setDoc(
      doc(db, 'crops', id),
      stripUndefined({
        ownerId: uid,
        farmId: clampStr(payload.farmId, 128),
        fieldId: clampStr(payload.fieldId, 128),
        fieldName: clampStr(payload.fieldName, 100) || 'Main Field',
        cropType: clampStr(payload.cropType, 64) || 'other',
        cropName: clampStr(payload.cropName, 100) || 'Crop',
        variety: clampStr(payload.variety, 100),
        plantingDate: payload.plantingDate.slice(0, 20),
        expectedDurationDays: Math.max(15, Math.min(1825, Math.round(payload.expectedDurationDays))),
        estimatedHarvestDate: clampStr(payload.estimatedHarvestDate, 20),
        estimatedHarvestRangeEnd: clampStr(payload.estimatedHarvestRangeEnd, 20),
        estimatedYieldKg:
          typeof payload.estimatedYieldKg === 'number' ? Math.max(0, payload.estimatedYieldKg) : undefined,
        stageId: clampStr(payload.stageId, 48) || 'land_prep',
        stageConfirmed: Boolean(payload.stageConfirmed),
        healthStatus: payload.healthStatus,
        seedQuantity: clampStr(payload.seedQuantity, 80),
        initialFertilizer: clampStr(payload.initialFertilizer, 200),
        soilType: clampStr(payload.soilType, 80),
        irrigationMethod: payload.irrigationMethod,
        areaValue: Math.max(0, Number(payload.areaValue) || 0),
        areaUnit: payload.areaUnit,
        districtSlug: clampStr(payload.districtSlug, 64),
        locationLabel: clampStr(payload.locationLabel, 160),
        photoUrl: clampStr(payload.photoUrl, 2000),
        notes: clampStr(payload.notes, 1000),
        harvestConfirmed: Boolean(payload.harvestConfirmed),
        harvestChecklist: payload.harvestChecklist?.slice(0, 12) ?? [],
        status: payload.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `crops/${id}`);
  }
}

export async function updateCropStageOrHealth(
  id: string,
  patch: Partial<
    Pick<
      CropRecordV2,
      | 'stageId'
      | 'stageConfirmed'
      | 'healthStatus'
      | 'harvestChecklist'
      | 'harvestConfirmed'
      | 'estimatedHarvestDate'
      | 'estimatedHarvestRangeEnd'
      | 'estimatedYieldKg'
      | 'status'
      | 'notes'
    >
  >
): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'crops', id),
      stripUndefined({
        ...patch,
        notes: clampStr(patch.notes, 1000),
        harvestChecklist: patch.harvestChecklist?.slice(0, 12),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `crops/${id}`);
  }
}

export async function deleteCrop(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'crops', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `crops/${id}`);
  }
}

// ---------- Crop Activities ----------
export async function createActivity(
  uid: string,
  payload: Omit<CropActivityRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('act');
  try {
    await setDoc(
      doc(db, 'cropActivities', id),
      stripUndefined({
        ownerId: uid,
        cropId: payload.cropId,
        activityType: payload.activityType,
        title: clampStr(payload.title, 140) || 'Activity',
        activityDate: payload.activityDate.slice(0, 20),
        summary: clampStr(payload.summary, 400),
        severity: payload.severity,
        notes: clampStr(payload.notes, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `cropActivities/${id}`);
  }
}

export async function updateActivity(
  id: string,
  patch: Partial<Pick<CropActivityRecord, 'activityType' | 'title' | 'activityDate' | 'summary' | 'severity' | 'notes'>>
): Promise<void> {
  try {
    await updateDoc(
      doc(db, 'cropActivities', id),
      stripUndefined({
        ...patch,
        title: clampStr(patch.title, 140),
        summary: clampStr(patch.summary, 400),
        notes: clampStr(patch.notes, 1000),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `cropActivities/${id}`);
  }
}

export async function deleteActivity(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'cropActivities', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `cropActivities/${id}`);
  }
}

// ---------- Fertilizer Records ----------
export async function createFertilizerRecord(
  uid: string,
  payload: Omit<FertilizerRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('fert');
  try {
    await setDoc(
      doc(db, 'fertilizerRecords', id),
      stripUndefined({
        ownerId: uid,
        cropId: payload.cropId,
        fertilizerName: clampStr(payload.fertilizerName, 120) || 'Fertilizer',
        quantityValue: Math.max(0, Number(payload.quantityValue) || 0),
        quantityUnit: payload.quantityUnit,
        applicationDate: payload.applicationDate.slice(0, 20),
        method: payload.method,
        notes: clampStr(payload.notes, 800),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `fertilizerRecords/${id}`);
  }
}

export async function deleteFertilizerRecord(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'fertilizerRecords', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `fertilizerRecords/${id}`);
  }
}

// ---------- Crop Observations ----------
export async function createObservation(
  uid: string,
  payload: Omit<CropObservationRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('obs');
  try {
    await setDoc(
      doc(db, 'cropObservations', id),
      stripUndefined({
        ownerId: uid,
        cropId: payload.cropId,
        cropName: clampStr(payload.cropName, 100) || 'Crop',
        symptomNotes: clampStr(payload.symptomNotes, 1200),
        possibleIdentification: clampStr(payload.possibleIdentification, 400),
        visualSymptoms: payload.visualSymptoms?.slice(0, 8).map((s) => s.slice(0, 240)),
        severityEstimate: payload.severityEstimate,
        suggestedNextSteps: payload.suggestedNextSteps?.slice(0, 8).map((s) => s.slice(0, 240)),
        expertRecommended: Boolean(payload.expertRecommended),
        uncertaintyNote: clampStr(payload.uncertaintyNote, 600),
        photoUrl: clampStr(payload.photoUrl, 2000),
        observedAt: payload.observedAt.slice(0, 30),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `cropObservations/${id}`);
  }
}

// ---------- AI Recommendations ----------
export async function createAiRecommendation(
  uid: string,
  payload: Omit<AiRecommendationRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('rec');
  try {
    await setDoc(
      doc(db, 'aiRecommendations', id),
      stripUndefined({
        ownerId: uid,
        cropId: payload.cropId,
        category: payload.category,
        recommendedAction: clampStr(payload.recommendedAction, 400) || 'Review crop',
        reason: clampStr(payload.reason, 800) || 'Based on current crop record',
        timing: clampStr(payload.timing, 160),
        priority: payload.priority,
        cropStage: clampStr(payload.cropStage, 80),
        supportingInfo: clampStr(payload.supportingInfo, 600),
        uncertaintyLevel: payload.uncertaintyLevel,
        status: payload.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `aiRecommendations/${id}`);
  }
}

export async function updateRecommendationStatus(
  id: string,
  status: AiRecommendationRecord['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'aiRecommendations', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `aiRecommendations/${id}`);
  }
}

// ---------- Weather Snapshots ----------
export async function saveWeatherSnapshot(
  uid: string,
  payload: Omit<WeatherSnapshotRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('wth');
  try {
    await setDoc(
      doc(db, 'weatherRecords', id),
      stripUndefined({
        ownerId: uid,
        districtSlug: clampStr(payload.districtSlug, 64) || 'kathmandu',
        temperatureC: Number(payload.temperatureC) || 0,
        humidityPct: Math.max(0, Math.min(100, Number(payload.humidityPct) || 0)),
        rainMm: typeof payload.rainMm === 'number' ? Math.max(0, payload.rainMm) : undefined,
        rainChancePct:
          typeof payload.rainChancePct === 'number'
            ? Math.max(0, Math.min(100, payload.rainChancePct))
            : undefined,
        windKmh: typeof payload.windKmh === 'number' ? Math.max(0, payload.windKmh) : undefined,
        weatherCode: typeof payload.weatherCode === 'number' ? payload.weatherCode : undefined,
        source: clampStr(payload.source, 80) || 'Open-Meteo',
        recordedAt: payload.recordedAt.slice(0, 40),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `weatherRecords/${id}`);
  }
}

// ---------- Market Price Records ----------
export async function createMarketRecord(
  uid: string,
  payload: Omit<MarketPriceRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('mkt');
  try {
    await setDoc(
      doc(db, 'marketPrices', id),
      stripUndefined({
        ownerId: uid,
        commodity: clampStr(payload.commodity, 120) || 'Crop',
        marketName: clampStr(payload.marketName, 120) || 'Market',
        unit: clampStr(payload.unit, 40) || 'kg',
        minPrice: typeof payload.minPrice === 'number' ? Math.max(0, payload.minPrice) : undefined,
        maxPrice: typeof payload.maxPrice === 'number' ? Math.max(0, payload.maxPrice) : undefined,
        avgPrice: Math.max(0, Number(payload.avgPrice) || 0),
        priceDate: clampStr(payload.priceDate, 40) || new Date().toISOString().slice(0, 10),
        sourceType: payload.sourceType,
        notes: clampStr(payload.notes, 400),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `marketPrices/${id}`);
  }
}

export async function deleteMarketRecord(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'marketPrices', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `marketPrices/${id}`);
  }
}

// ---------- Expert Consultations ----------
export async function createConsultation(
  uid: string,
  payload: Omit<ExpertConsultationRecord, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('exp');
  try {
    await setDoc(
      doc(db, 'expertConsultations', id),
      stripUndefined({
        ownerId: uid,
        cropId: clampStr(payload.cropId, 128),
        cropName: clampStr(payload.cropName, 100) || 'Crop',
        farmerName: clampStr(payload.farmerName, 100) || 'Farmer',
        districtSlug: clampStr(payload.districtSlug, 64) || 'kathmandu',
        title: clampStr(payload.title, 160) || 'Consultation',
        symptoms: clampStr(payload.symptoms, 2000) || 'Needs review',
        preliminaryAiSummary: clampStr(payload.preliminaryAiSummary, 1200),
        photoUrl: clampStr(payload.photoUrl, 2000),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `expertConsultations/${id}`);
  }
}

export async function respondConsultation(
  id: string,
  response: {
    status: 'under_review' | 'resolved';
    expertName: string;
    expertResponse: string;
    isDemoExpert: boolean;
  }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'expertConsultations', id), {
      status: response.status,
      expertName: clampStr(response.expertName, 100) || 'Demo Agronomist',
      expertResponse: clampStr(response.expertResponse, 2000) || '',
      isDemoExpert: response.isDemoExpert,
      expertRespondedAt: new Date().toISOString().slice(0, 30),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `expertConsultations/${id}`);
  }
}

// ---------- Notifications ----------
export async function createNotification(
  uid: string,
  payload: Omit<KrishiNotificationRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('ntf');
  try {
    await setDoc(
      doc(db, 'notifications', id),
      stripUndefined({
        ownerId: uid,
        cropId: clampStr(payload.cropId, 128),
        type: payload.type,
        title: clampStr(payload.title, 160) || 'Reminder',
        body: clampStr(payload.body, 600),
        priority: payload.priority,
        dueDate: clampStr(payload.dueDate, 30),
        status: payload.status,
        dedupeKey: clampStr(payload.dedupeKey, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function updateNotificationStatus(
  id: string,
  status: KrishiNotificationRecord['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
  }
}
