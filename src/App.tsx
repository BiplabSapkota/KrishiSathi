import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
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
  KrishiRoute,
  Language,
  MarketPriceRecord,
  UserProfile,
} from './types/krishi';
import { auth, googleProvider } from './services/firebase';
import {
  createActivity,
  createAiRecommendation,
  createConsultation,
  createCrop,
  createFarm,
  createFertilizerRecord,
  createField,
  createMarketRecord,
  createNotification,
  createObservation,
  deleteActivity,
  deleteCrop,
  deleteFarm,
  deleteFertilizerRecord,
  deleteField,
  deleteMarketRecord,
  fetchActivities,
  fetchConsultations,
  fetchCrops,
  fetchFarms,
  fetchFertilizers,
  fetchFields,
  fetchMarketRecords,
  fetchNotifications,
  fetchObservations,
  fetchRecommendations,
  fetchUserProfile,
  respondConsultation,
  updateCropStageOrHealth,
  updateNotificationStatus,
  updateRecommendationStatus,
  upsertUserProfile,
} from './services/firestoreService';
import { computeCropProgress } from './data/cropProfiles';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { KrishiLayout } from './components/KrishiLayout';
import { KrishiDashboard } from './pages/KrishiDashboard';
import { KrishiCrops } from './pages/KrishiCrops';
import { KrishiActivities } from './pages/KrishiActivities';
import { KrishiAdvisor } from './pages/KrishiAdvisor';
import { Weather } from './pages/Weather';
import { KrishiMarket } from './pages/KrishiMarket';
import { KrishiExpert } from './pages/KrishiExpert';
import { KrishiAnalytics } from './pages/KrishiAnalytics';
import { KrishiProfile } from './pages/KrishiProfile';
import { VoiceHelpline } from './pages/VoiceHelpline';

function KrishiAppInner() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      return localStorage.getItem('krishi_lang') === 'en' ? 'en' : 'ne';
    } catch {
      return 'ne';
    }
  });
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [route, setRoute] = useState<KrishiRoute>('dashboard');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [farms, setFarms] = useState<FarmRecord[]>([]);
  const [fields, setFields] = useState<FieldRecord[]>([]);
  const [crops, setCrops] = useState<CropRecordV2[]>([]);
  const [activities, setActivities] = useState<CropActivityRecord[]>([]);
  const [fertilizers, setFertilizers] = useState<FertilizerRecord[]>([]);
  const [observations, setObservations] = useState<CropObservationRecord[]>([]);
  const [recommendations, setRecommendations] = useState<AiRecommendationRecord[]>([]);
  const [marketRecords, setMarketRecords] = useState<MarketPriceRecord[]>([]);
  const [consultations, setConsultations] = useState<ExpertConsultationRecord[]>([]);
  const [notifications, setNotifications] = useState<KrishiNotificationRecord[]>([]);

  const [selectedCropId, setSelectedCropId] = useState<string | null>(null);
  const [openAddCrop, setOpenAddCrop] = useState(false);
  const [contextualCropId, setContextualCropId] = useState<string | null>(null);
  const [expertDraft, setExpertDraft] = useState<{
    cropId: string;
    cropName: string;
    title: string;
    symptoms: string;
    preliminaryAiSummary?: string;
  } | null>(null);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: Language = prev === 'ne' ? 'en' : 'ne';
      try {
        localStorage.setItem('krishi_lang', next);
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  }, []);

  // Auth subscription
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load owner-scoped Firestore workspace on sign-in
  const loadWorkspace = useCallback(async (uid: string, authUser: User) => {
    setDataLoading(true);
    setLoadError(null);
    try {
      let userProf = await fetchUserProfile(uid);
      if (!userProf) {
        const defaultProf: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'> = {
          name: authUser.displayName?.trim() || authUser.email?.split('@')[0] || 'Farmer',
          email: authUser.email ?? undefined,
          districtSlug: 'kathmandu',
          preferredLanguage: 'ne',
          defaultUnit: 'ropani',
          farmingType: 'mixed',
        };
        await upsertUserProfile(uid, defaultProf, true);
        userProf = { uid, ...defaultProf };
      }
      setProfile(userProf);
      setLang(userProf.preferredLanguage === 'en' ? 'en' : 'ne');

      const [
        fList,
        fldList,
        cList,
        aList,
        fertList,
        obsList,
        recList,
        mktList,
        expList,
        ntfList,
      ] = await Promise.all([
        fetchFarms(uid),
        fetchFields(uid),
        fetchCrops(uid),
        fetchActivities(uid),
        fetchFertilizers(uid),
        fetchObservations(uid),
        fetchRecommendations(uid),
        fetchMarketRecords(uid),
        fetchConsultations(uid),
        fetchNotifications(uid),
      ]);

      setFarms(fList);
      setFields(fldList);
      setCrops(cList);
      setActivities(aList);
      setFertilizers(fertList);
      setObservations(obsList);
      setRecommendations(recList);
      setMarketRecords(mktList);
      setConsultations(expList);
      setNotifications(ntfList);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load farm records.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && user) {
      loadWorkspace(user.uid, user);
    } else if (authReady && !user) {
      setProfile(null);
      setFarms([]);
      setFields([]);
      setCrops([]);
      setActivities([]);
      setFertilizers([]);
      setObservations([]);
      setRecommendations([]);
      setMarketRecords([]);
      setConsultations([]);
      setNotifications([]);
    }
  }, [authReady, user, loadWorkspace]);

  const handleSignIn = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  const uid = user?.uid ?? '';

  // ---------- Mutation Wrappers (keep UI & Firestore in sync) ----------
  const handleSaveProfile = useCallback(
    async (next: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      await upsertUserProfile(uid, next, false);
      setProfile((prev) => ({ ...(prev ?? { uid }), ...next, uid }));
    },
    [uid]
  );

  const handleCreateFarm = useCallback(
    async (payload: Omit<FarmRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = await createFarm(uid, payload);
      setFarms((prev) => [{ id, ownerId: uid, ...payload }, ...prev]);
    },
    [uid]
  );

  const handleDeleteFarm = useCallback(async (id: string) => {
    await deleteFarm(id);
    setFarms((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleCreateField = useCallback(
    async (payload: Omit<FieldRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = await createField(uid, payload);
      setFields((prev) => [{ id, ownerId: uid, ...payload }, ...prev]);
    },
    [uid]
  );

  const handleDeleteField = useCallback(async (id: string) => {
    await deleteField(id);
    setFields((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleCreateCrop = useCallback(
    async (payload: Omit<CropRecordV2, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = await createCrop(uid, payload);
      const created: CropRecordV2 = { id, ownerId: uid, ...payload };
      setCrops((prev) => [created, ...prev]);

      // Automatically create a harvest reminder notification when harvest window is near or newly registered
      const prog = computeCropProgress(created);
      const ntfPayload: Omit<KrishiNotificationRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
        cropId: id,
        type: 'harvest',
        title: `${created.cropName}: ${lang === 'ne' ? 'भित्राउने अनुमानित समय' : 'Estimated Harvest Window'}`,
        body:
          lang === 'ne'
            ? `${created.fieldName} को ${created.cropName} करिब ${prog.estimatedHarvestDate} मा तयार हुने अनुमान छ।`
            : `${created.cropName} at ${created.fieldName} is estimated ready around ${prog.estimatedHarvestDate}.`,
        priority: prog.approachingHarvest ? 'high' : 'low',
        dueDate: prog.estimatedHarvestDate,
        status: 'unread',
        dedupeKey: `harvest_${id}`,
      };
      const ntfId = await createNotification(uid, ntfPayload);
      setNotifications((prev) => [{ id: ntfId, ownerId: uid, ...ntfPayload }, ...prev]);
    },
    [uid, lang]
  );

  const handleUpdateCrop = useCallback(
    async (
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
    ) => {
      await updateCropStageOrHealth(id, patch);
      setCrops((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    },
    []
  );

  const handleDeleteCrop = useCallback(async (id: string) => {
    await deleteCrop(id);
    setCrops((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const handleCreateActivity = useCallback(
    async (payload: Omit<CropActivityRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = await createActivity(uid, payload);
      setActivities((prev) => [{ id, ownerId: uid, ...payload }, ...prev]);
    },
    [uid]
  );

  const handleDeleteActivity = useCallback(async (id: string) => {
    await deleteActivity(id);
    setActivities((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const handleCreateFertilizer = useCallback(
    async (payload: Omit<FertilizerRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = await createFertilizerRecord(uid, payload);
      setFertilizers((prev) => [{ id, ownerId: uid, ...payload }, ...prev]);
    },
    [uid]
  );

  const handleDeleteFertilizer = useCallback(async (id: string) => {
    await deleteFertilizerRecord(id);
    setFertilizers((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleSaveObservation = useCallback(
    async (payload: Omit<CropObservationRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = await createObservation(uid, payload);
      setObservations((prev) => [{ id, ownerId: uid, ...payload }, ...prev]);
    },
    [uid]
  );

  const handleSaveRecommendation = useCallback(
    async (payload: Omit<AiRecommendationRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = await createAiRecommendation(uid, payload);
      setRecommendations((prev) => [{ id, ownerId: uid, ...payload }, ...prev]);
    },
    [uid]
  );

  const handleUpdateRecStatus = useCallback(
    async (id: string, status: AiRecommendationRecord['status']) => {
      await updateRecommendationStatus(id, status);
      setRecommendations((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    },
    []
  );

  const handleSaveMarket = useCallback(
    async (payload: Omit<MarketPriceRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = await createMarketRecord(uid, payload);
      setMarketRecords((prev) => [{ id, ownerId: uid, ...payload }, ...prev]);
    },
    [uid]
  );

  const handleDeleteMarket = useCallback(async (id: string) => {
    await deleteMarketRecord(id);
    setMarketRecords((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const handleCreateConsultation = useCallback(
    async (
      payload: Omit<ExpertConsultationRecord, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'>
    ) => {
      if (!uid) return;
      const id = await createConsultation(uid, payload);
      setConsultations((prev) => [
        { id, ownerId: uid, status: 'pending', ...payload },
        ...prev,
      ]);
    },
    [uid]
  );

  const handleForwardCallToExpert = useCallback(
    async (payload: {
      cropId?: string;
      cropName: string;
      title: string;
      symptoms: string;
      preliminaryAiSummary?: string;
    }) => {
      if (!uid || !profile) return;
      const consultationPayload: Omit<ExpertConsultationRecord, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'> = {
        cropId: payload.cropId,
        cropName: payload.cropName,
        farmerName: profile.name,
        districtSlug: profile.districtSlug,
        title: payload.title,
        symptoms: payload.symptoms,
        preliminaryAiSummary: payload.preliminaryAiSummary,
      };
      const id = await createConsultation(uid, consultationPayload);
      setConsultations((prev) => [
        { id, ownerId: uid, status: 'pending', ...consultationPayload },
        ...prev,
      ]);

      const ntfPayload: Omit<KrishiNotificationRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
        cropId: payload.cropId,
        type: 'expert',
        title: lang === 'ne' ? 'कल विशेषज्ञको क्युमा पठाइयो' : 'Voice call forwarded to experts',
        body: payload.title,
        priority: 'high',
        status: 'unread',
        dedupeKey: `voice_fwd_${id}`,
      };
      const ntfId = await createNotification(uid, ntfPayload);
      setNotifications((prev) => [{ id: ntfId, ownerId: uid, ...ntfPayload }, ...prev]);
    },
    [uid, profile, lang]
  );

  const handleRespondConsultation = useCallback(
    async (
      id: string,
      response: { status: 'under_review' | 'resolved'; expertName: string; expertResponse: string; isDemoExpert: boolean }
    ) => {
      await respondConsultation(id, response);
      setConsultations((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                ...response,
                expertRespondedAt: new Date().toISOString().slice(0, 10),
              }
            : c
        )
      );
      if (uid) {
        const ntfPayload: Omit<KrishiNotificationRecord, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
          type: 'expert',
          title: lang === 'ne' ? 'परामर्शमा जवाफ आयो (डेमो)' : 'Consultation Response (Demo)',
          body: response.expertResponse.slice(0, 160),
          priority: 'medium',
          status: 'unread',
        };
        const ntfId = await createNotification(uid, ntfPayload);
        setNotifications((prev) => [{ id: ntfId, ownerId: uid, ...ntfPayload }, ...prev]);
      }
    },
    [uid, lang]
  );

  const handleNotificationAction = useCallback(
    async (id: string, status: 'completed' | 'dismissed') => {
      await updateNotificationStatus(id, status);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, status } : n)));
    },
    []
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f6f7f2] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#1b6b44]" />
      </div>
    );
  }

  if (!user) {
    return <AuthGate lang={lang} onToggleLang={toggleLang} onSignIn={handleSignIn} />;
  }

  if (dataLoading || !profile) {
    return (
      <div className="min-h-screen bg-[#f6f7f2] flex flex-col items-center justify-center gap-3 text-sm text-[#4f5e53]">
        <Loader2 className="w-7 h-7 animate-spin text-[#1b6b44]" />
        <span>
          {loadError
            ? loadError
            : lang === 'ne'
              ? 'तपाईंको कृषि विवरण लोड हुँदैछ...'
              : 'Loading your private farm workspace...'}
        </span>
      </div>
    );
  }

  return (
    <KrishiLayout
      lang={lang}
      onToggleLang={toggleLang}
      route={route}
      onNavigate={(r) => {
        setRoute(r);
        if (r !== 'crops') setSelectedCropId(null);
      }}
      farmerName={profile.name}
      notifications={notifications}
      onNotificationAction={handleNotificationAction}
      onSignOut={handleSignOut}
    >
      {route === 'dashboard' && (
        <KrishiDashboard
          lang={lang}
          profile={profile}
          farms={farms}
          fields={fields}
          crops={crops}
          activities={activities}
          fertilizers={fertilizers}
          recommendations={recommendations}
          onNavigate={setRoute}
          onSelectCrop={(id) => {
            setSelectedCropId(id);
            setRoute('crops');
          }}
          onQuickAddCrop={() => {
            setSelectedCropId(null);
            setOpenAddCrop(true);
            setRoute('crops');
          }}
        />
      )}

      {route === 'voice' && (
        <VoiceHelpline
          lang={lang}
          profile={profile}
          crops={crops}
          activities={activities}
          fertilizers={fertilizers}
          onForwardToExpert={handleForwardCallToExpert}
          onNavigateExpert={() => setRoute('expert')}
        />
      )}

      {route === 'crops' && (
        <KrishiCrops
          lang={lang}
          profile={profile}
          fields={fields}
          crops={crops}
          activities={activities}
          fertilizers={fertilizers}
          selectedCropId={selectedCropId}
          openAddInitially={openAddCrop}
          onClearOpenAdd={() => setOpenAddCrop(false)}
          onSelectCrop={setSelectedCropId}
          onCreateCrop={handleCreateCrop}
          onUpdateCrop={handleUpdateCrop}
          onDeleteCrop={handleDeleteCrop}
          onAskAiForCrop={(cropId) => {
            setContextualCropId(cropId);
            setRoute('advisor');
          }}
          onLogActivityForCrop={(cropId) => {
            setContextualCropId(cropId);
            setRoute('activities');
          }}
        />
      )}

      {route === 'activities' && (
        <KrishiActivities
          lang={lang}
          crops={crops}
          activities={activities}
          fertilizers={fertilizers}
          recommendations={recommendations}
          initialCropId={contextualCropId}
          onCreateActivity={handleCreateActivity}
          onDeleteActivity={handleDeleteActivity}
          onCreateFertilizer={handleCreateFertilizer}
          onDeleteFertilizer={handleDeleteFertilizer}
          onUpdateRecStatus={handleUpdateRecStatus}
        />
      )}

      {route === 'advisor' && (
        <KrishiAdvisor
          lang={lang}
          profile={profile}
          crops={crops}
          activities={activities}
          fertilizers={fertilizers}
          observations={observations}
          recommendations={recommendations}
          initialCropId={contextualCropId}
          onSaveRecommendation={handleSaveRecommendation}
          onUpdateRecStatus={handleUpdateRecStatus}
          onSaveObservation={handleSaveObservation}
          onEscalateToExpert={(draft) => {
            setExpertDraft(draft);
            setRoute('expert');
          }}
          onOpenVoice={() => setRoute('voice')}
        />
      )}

      {route === 'weather' && (
        <Weather lang={lang} defaultDistrictSlug={profile.districtSlug} />
      )}

      {route === 'market' && (
        <KrishiMarket
          lang={lang}
          savedPrices={marketRecords}
          onSavePrice={handleSaveMarket}
          onDeletePrice={handleDeleteMarket}
        />
      )}

      {route === 'expert' && (
        <KrishiExpert
          lang={lang}
          profile={profile}
          crops={crops}
          consultations={consultations}
          draft={expertDraft}
          onClearDraft={() => setExpertDraft(null)}
          onCreateConsultation={handleCreateConsultation}
          onRespondConsultation={handleRespondConsultation}
        />
      )}

      {route === 'analytics' && (
        <KrishiAnalytics
          lang={lang}
          crops={crops}
          activities={activities}
          fertilizers={fertilizers}
          observations={observations}
        />
      )}

      {route === 'profile' && (
        <KrishiProfile
          lang={lang}
          profile={profile}
          farms={farms}
          fields={fields}
          onSaveProfile={handleSaveProfile}
          onCreateFarm={handleCreateFarm}
          onDeleteFarm={handleDeleteFarm}
          onCreateField={handleCreateField}
          onDeleteField={handleDeleteField}
        />
      )}
    </KrishiLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KrishiAppInner />
    </ErrorBoundary>
  );
}
