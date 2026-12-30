import type {
  Conversation,
  CropRecord,
  ExpertCase,
  FarmerProfile,
  FarmPlot,
  Language,
  UserRole,
} from '../types/smartKrishi';

const STORAGE_KEYS = {
  profile: 'smart_krishi_profile_v1',
  farms: 'smart_krishi_farms_v1',
  crops: 'smart_krishi_crops_v1',
  conversations: 'smart_krishi_conversations_v1',
  cases: 'smart_krishi_cases_v1',
  lang: 'smart_krishi_lang_v1',
  role: 'smart_krishi_role_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function loadLanguage(): Language {
  const val = safeRead<string>(STORAGE_KEYS.lang, 'ne');
  return val === 'en' ? 'en' : 'ne';
}

export function saveLanguage(lang: Language): void {
  safeWrite(STORAGE_KEYS.lang, lang);
}

export function loadRole(): UserRole {
  const val = safeRead<string>(STORAGE_KEYS.role, 'farmer');
  return val === 'expert' ? 'expert' : 'farmer';
}

export function saveRole(role: UserRole): void {
  safeWrite(STORAGE_KEYS.role, role);
}

export function loadProfile(): FarmerProfile | null {
  return safeRead<FarmerProfile | null>(STORAGE_KEYS.profile, null);
}

export function saveProfile(profile: FarmerProfile): void {
  safeWrite(STORAGE_KEYS.profile, profile);
}

export function loadFarms(): FarmPlot[] {
  return safeRead<FarmPlot[]>(STORAGE_KEYS.farms, []);
}

export function saveFarms(farms: FarmPlot[]): void {
  safeWrite(STORAGE_KEYS.farms, farms);
}

export function loadCrops(): CropRecord[] {
  return safeRead<CropRecord[]>(STORAGE_KEYS.crops, []);
}

export function saveCrops(crops: CropRecord[]): void {
  safeWrite(STORAGE_KEYS.crops, crops);
}

export function loadConversations(): Conversation[] {
  return safeRead<Conversation[]>(STORAGE_KEYS.conversations, []);
}

export function saveConversations(conversations: Conversation[]): void {
  safeWrite(STORAGE_KEYS.conversations, conversations.slice(0, 40));
}

export function loadExpertCases(): ExpertCase[] {
  return safeRead<ExpertCase[]>(STORAGE_KEYS.cases, []);
}

export function saveExpertCases(cases: ExpertCase[]): void {
  safeWrite(STORAGE_KEYS.cases, cases.slice(0, 50));
}

export function seedDemoWorkspace(): {
  profile: FarmerProfile;
  farms: FarmPlot[];
  crops: CropRecord[];
  conversations: Conversation[];
  cases: ExpertCase[];
} {
  const now = new Date().toISOString();
  const profile: FarmerProfile = {
    id: 'demo_farmer_1',
    name: 'राम बहादुर थापा (डेमो किसान)',
    phoneNote: 'नमूना प्रोफाइल',
    districtSlug: 'kavrepalanchok',
    municipality: 'पनौती नगरपालिका',
    locality: 'वडा नं. ४, खोपासी',
    preferredLanguage: 'ne',
    defaultUnit: 'ropani',
    farmingType: 'mixed',
    irrigationSummary: 'थोपा सिँचाइ र आकाशे पानी',
    updatedAt: now,
  };

  const farm1Id = 'demo_farm_1';
  const farm2Id = 'demo_farm_2';
  const farms: FarmPlot[] = [
    {
      id: farm1Id,
      name: 'घर पछाडिको टनेल बारी',
      districtSlug: 'kavrepalanchok',
      municipality: 'पनौती नगरपालिका',
      areaValue: 3,
      areaUnit: 'ropani',
      irrigationType: 'drip',
      farmingMethod: 'tunnel',
      notes: 'गोलभेडा र मौसम अनुसार तरकारी खेती',
      createdAt: now,
    },
    {
      id: farm2Id,
      name: 'खोला किनारको खेत',
      districtSlug: 'kavrepalanchok',
      municipality: 'पनौती नगरपालिका',
      areaValue: 5.5,
      areaUnit: 'ropani',
      irrigationType: 'canal',
      farmingMethod: 'conventional',
      notes: 'धान र आलु पालैपालो लगाइने खेत',
      createdAt: now,
    },
  ];

  const crops: CropRecord[] = [
    {
      id: 'demo_crop_1',
      farmId: farm1Id,
      cropName: 'गोलभेडा',
      variety: 'सिर्जना (हाइब्रिड)',
      plantingDate: '2026-10-15',
      stage: 'flowering',
      notes: 'तल्ला पातमा हल्का पहेँलोपन देखिन थालेको',
      createdAt: now,
    },
    {
      id: 'demo_crop_2',
      farmId: farm2Id,
      cropName: 'आलु',
      variety: 'जनकदेव',
      plantingDate: '2026-11-02',
      stage: 'vegetative',
      notes: 'बिहान हुस्सु लाग्ने ठाउँ',
      createdAt: now,
    },
  ];

  const conversations: Conversation[] = [
    {
      id: 'demo_conv_1',
      title: 'गोलभेडाको तल्लो पात पहेँलो भएको बारे',
      channel: 'web_chat',
      farmId: farm1Id,
      cropId: 'demo_crop_1',
      cropLabel: 'गोलभेडा',
      messages: [
        {
          id: 'demo_msg_1',
          role: 'user',
          channel: 'web_chat',
          text: 'मेरो टनेलको गोलभेडाको तल्ला पातहरू पहेँलो हुँदै गएका छन्। के कारण हुन सक्छ?',
          createdAt: now,
        },
        {
          id: 'demo_msg_2',
          role: 'assistant',
          channel: 'web_chat',
          text: 'तपाईंको टनेलमा भएको गोलभेडाको तल्ला पात पहेँलो हुने समस्या पानीको असन्तुलन, नाइट्रोजन कमी वा ओसिलो वातावरणले हुने ढुसी संक्रमणका कारण हुन सक्छ।',
          advice: {
            whatIUnderstood: 'पनौतीस्थित टनेल बारीको फूल फुल्ने चरणको गोलभेडामा तल्ला पात पहेँलो भइरहेका छन्।',
            possibleCauses: [
              'अत्यधिक वा असन्तुलित सिँचाइका कारण जरामा हावाको कमी',
              'नाइट्रोजन वा सूक्ष्म पोषक तत्वको कमी',
              'उच्च आर्द्रताका कारण सुरुवाती ढुसी वा पातको रोग',
            ],
            uncertaintyLevel: 'moderate',
            uncertaintyNote: 'पातमा दाग छ कि छैन र कति दिनदेखि सुरु भयो भन्ने जानकारी नभएकोले प्रत्यक्ष जाँच आवश्यक छ।',
            whatToCheckNext: [
              'पहेँलो पातमा काला वा खैरा थोप्ला छन् कि छैनन्?',
              'माटो धेरै भिजेको वा सुक्खा छ?',
              'समस्या कति बोटमा फैलिएको छ?',
            ],
            safeNextSteps: [
              'दिउँसो टनेलको झ्याल/ढोका खोलेर हावा आवतजावत बढाउनुहोस्।',
              'साँझपख पात भिजाएर पानी नहाल्नुहोस्; थोपा सिँचाइ फेदमा मात्र सीमित राख्नुहोस्।',
              'धेरै खराब भएका तल्ला पात हटाएर बारीबाहिर सुरक्षित रूपमा नष्ट गर्नुहोस्।',
            ],
            precautions: [
              'पहिचान निश्चित नगरी कडा रासायनिक विषादी नछर्नुहोस्।',
              'लक्षण माथिल्ला पातमा छिटो फैलिए स्थानीय कृषि प्राविधिक (JTA) सँग सल्लाह लिनुहोस्।',
            ],
            recommendExpert: true,
            expertReason: 'लक्षण अझै स्पष्ट नभएकोले पातको स्पष्ट फोटोसहित विशेषज्ञ समीक्षा उपयोगी हुन्छ।',
            sourcesUsed: ['कृषि तथा पशुपन्छी विकास मन्त्रालय (MoALD) विस्तार सामग्री सारांश (क्युरेटेड)'],
            spokenSummary:
              'गोलभेडाको तल्ला पात पहेँलो हुनु पानीको असन्तुलन, मल कमी वा ओसिलो हावाको कारण हुन सक्छ। अहिले टनेलमा हावा खेल्न दिनुहोस् र नजिकका दागहरू जाँच गरी कृषि प्राविधिकलाई देखाउनुहोस्।',
          },
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const cases: ExpertCase[] = [
    {
      id: 'demo_case_1',
      farmerName: profile.name,
      districtSlug: profile.districtSlug,
      municipality: profile.municipality,
      farmSummary: 'घर पछाडिको टनेल बारी · 3 रोपनी · थोपा सिँचाइ',
      cropName: 'गोलभेडा',
      title: 'फूल फुल्ने बेला तल्ला पात पहेँलो हुने (डेमो केस)',
      description: 'पछिल्लो १ हप्तादेखि ६-७ वटा बोटका तल्ला पात पहेँलो भएका छन्।',
      symptoms: 'पातको किनारा हल्का सुक्न थालेको छ, फलमा दाग छैन।',
      preliminaryAiSummary: 'असन्तुलित सिँचाइ, पोषक तत्व कमी वा सुरुवाती ढुसीको सम्भावना (मध्यम अनिश्चितता)।',
      sharedTranscript: 'किसान: टनेलको गोलभेडाको तल्ला पात पहेँलो हुँदैछन्।',
      shareConversationConsent: true,
      callbackRequested: true,
      callbackNote: 'बिहान १० बजे पछि (कृत्रिम अनुरोध — वास्तविक फोन कल होइन)',
      status: 'under_review',
      createdAt: now,
      updatedAt: now,
    },
  ];

  saveProfile(profile);
  saveFarms(farms);
  saveCrops(crops);
  saveConversations(conversations);
  saveExpertCases(cases);
  return { profile, farms, crops, conversations, cases };
}

export function clearWorkspace(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  });
}
