export interface DistrictLocation {
  slug: string;
  nameNe: string;
  nameEn: string;
  provinceNe: string;
  provinceEn: string;
  lat: number;
  lon: number;
  elevationM: number;
}

export const NEPAL_DISTRICT_ALLOWLIST: DistrictLocation[] = [
  { slug: 'kathmandu', nameNe: 'काठमाडौँ', nameEn: 'Kathmandu', provinceNe: 'बागमती', provinceEn: 'Bagmati', lat: 27.7172, lon: 85.324, elevationM: 1400 },
  { slug: 'lalitpur', nameNe: 'ललितपुर', nameEn: 'Lalitpur', provinceNe: 'बागमती', provinceEn: 'Bagmati', lat: 27.6644, lon: 85.3188, elevationM: 1350 },
  { slug: 'kavrepalanchok', nameNe: 'काभ्रेपलाञ्चोक', nameEn: 'Kavrepalanchok', provinceNe: 'बागमती', provinceEn: 'Bagmati', lat: 27.6244, lon: 85.565, elevationM: 1550 },
  { slug: 'chitwan', nameNe: 'चितवन', nameEn: 'Chitwan', provinceNe: 'बागमती', provinceEn: 'Bagmati', lat: 27.5291, lon: 84.3542, elevationM: 210 },
  { slug: 'kaski', nameNe: 'कास्की (पोखरा)', nameEn: 'Kaski (Pokhara)', provinceNe: 'गण्डकी', provinceEn: 'Gandaki', lat: 28.2096, lon: 83.9856, elevationM: 827 },
  { slug: 'jhapa', nameNe: 'झापा', nameEn: 'Jhapa', provinceNe: 'कोशी', provinceEn: 'Koshi', lat: 26.6435, lon: 87.9896, elevationM: 110 },
  { slug: 'morang', nameNe: 'मोरङ (विराटनगर)', nameEn: 'Morang (Biratnagar)', provinceNe: 'कोशी', provinceEn: 'Koshi', lat: 26.4525, lon: 87.2718, elevationM: 80 },
  { slug: 'ilam', nameNe: 'इलाम', nameEn: 'Ilam', provinceNe: 'कोशी', provinceEn: 'Koshi', lat: 26.9094, lon: 87.9282, elevationM: 1210 },
  { slug: 'dhanusha', nameNe: 'धनुषा (जनकपुर)', nameEn: 'Dhanusha (Janakpur)', provinceNe: 'मधेश', provinceEn: 'Madhesh', lat: 26.7271, lon: 85.9407, elevationM: 74 },
  { slug: 'rupandehi', nameNe: 'रुपन्देही (बुटवल)', nameEn: 'Rupandehi (Butwal)', provinceNe: 'लुम्बिनी', provinceEn: 'Lumbini', lat: 27.7006, lon: 83.4483, elevationM: 150 },
  { slug: 'dang', nameNe: 'दाङ', nameEn: 'Dang', provinceNe: 'लुम्बिनी', provinceEn: 'Lumbini', lat: 28.0539, lon: 82.486, elevationM: 700 },
  { slug: 'palpa', nameNe: 'पाल्पा', nameEn: 'Palpa', provinceNe: 'लुम्बिनी', provinceEn: 'Lumbini', lat: 27.8669, lon: 83.5503, elevationM: 1350 },
  { slug: 'banke', nameNe: 'बाँके (नेपालगञ्ज)', nameEn: 'Banke (Nepalgunj)', provinceNe: 'लुम्बिनी', provinceEn: 'Lumbini', lat: 28.05, lon: 81.6167, elevationM: 150 },
  { slug: 'jumla', nameNe: 'जुम्ला', nameEn: 'Jumla', provinceNe: 'कर्णाली', provinceEn: 'Karnali', lat: 29.2747, lon: 82.1838, elevationM: 2514 },
  { slug: 'surkhet', nameNe: 'सुर्खेत', nameEn: 'Surkhet', provinceNe: 'कर्णाली', provinceEn: 'Karnali', lat: 28.5979, lon: 81.6331, elevationM: 720 },
  { slug: 'kailali', nameNe: 'कैलाली (धनगढी)', nameEn: 'Kailali (Dhangadhi)', provinceNe: 'सुदूरपश्चिम', provinceEn: 'Sudurpashchim', lat: 28.6852, lon: 80.583, elevationM: 185 },
];

export interface KnowledgeItem {
  id: string;
  title: string;
  cropKeywords: string[];
  topicKeywords: string[];
  content: string;
  sourceName: string;
  lastReviewedAt: string;
  language: 'ne' | 'en' | 'bilingual';
}

export const CURATED_KNOWLEDGE: KnowledgeItem[] = [
  {
    id: 'rice-blast-care',
    title: 'धानको मरुवा / पात थोप्ले रोग — प्रारम्भिक व्यवस्थापन (Rice Blast / Leaf Spot Care)',
    cropKeywords: ['धान', 'rice', 'paddy', 'dhan'],
    topicKeywords: ['पात', 'थोप्ले', 'पहेँलो', 'मरुवा', 'blast', 'spot', 'yellow', 'fungus', 'ढुसी', 'रोग', 'दाग'],
    content:
      'धानको पातमा आँखा आकारका खैरा/खरानी दाग देखिए मरुवा (blast) को सम्भावना हुन सक्छ तर नाइट्रोजन कमी वा अन्य ढुसी रोगसँग लक्षण मिल्न सक्छ। खेतमा लगातार पानी जम्न नदिनुहोस्, अत्यधिक युरिया प्रयोग नगर्नुहोस्, र सन्तुलित मल व्यवस्थापन गर्नुहोस्। रोग फैलिएको देखिए नजिकको कृषि प्राविधिक (JTA) वा कृषि ज्ञान केन्द्रमा पातको नमुना देखाउनुहोस्।',
    sourceName: 'नेपाल कृषि अनुसन्धान परिषद् (NARC) को सामान्य सल्लाह सारांश (क्युरेटेड)',
    lastReviewedAt: '2026-01',
    language: 'bilingual',
  },
  {
    id: 'tomato-blight-management',
    title: 'गोलभेडाको डढुवा र पात घुम्चिने समस्या (Tomato Blight & Leaf Curl Guidance)',
    cropKeywords: ['गोलभेडा', 'टमाटर', 'tomato', 'golbheda'],
    topicKeywords: ['डढुवा', 'पात', 'पहेँलो', 'काटो', 'कालो', 'कुहिने', 'घुम्चिने', 'blight', 'curl', 'wilting', 'ओइलाउने', 'कीरा'],
    content:
      'गोलभेडामा पात र फलमा काला/खैरा दाग ओसिलो मौसममा डढुवा (blight) का कारण हुन सक्छन् भने पात घुम्चिने वा पहेँलो हुने समस्या भाइरस, सेतो झिङ्गा वा पोषक तत्व असन्तुलनले हुन सक्छ। टनेल वा बारीमा हावा चल्ने दूरी राख्नुहोस्, तल्लो रोगी पात हटाएर बारीबाहिर सुरक्षित रूपमा नष्ट गर्नुहोस्, र पात भिजाएर साँझमा सिँचाइ नगर्नुहोस्। निश्चित निदान र सुरक्षित औषधिको लागि कृषि प्राविधिकसँग परामर्श लिनुहोस्।',
    sourceName: 'कृषि तथा पशुपन्छी विकास मन्त्रालय (MoALD) विस्तार सामग्री सारांश (क्युरेटेड)',
    lastReviewedAt: '2026-01',
    language: 'bilingual',
  },
  {
    id: 'potato-late-blight',
    title: 'आलुको पछौटे डढुवा रोकथाम (Potato Late Blight Prevention)',
    cropKeywords: ['आलु', 'potato', 'aalu'],
    topicKeywords: ['डढुवा', 'पात', 'कालो', 'कुहिने', 'ओसिलो', 'हुस्सु', 'blight', 'rot', 'spots', 'पहेँलो'],
    content:
      'चिसो, हुस्सु र उच्च आर्द्रता हुँदा आलुमा पछौटे डढुवा छिटो फैलिन सक्छ। पातको किनारामा पानीले भिजेजस्तो हरियो-खैरो दाग र तल्लो भागमा सेतो ढुसी देखिनु सामान्य लक्षण हो। स्वस्थ बीउ छनोट गर्नुहोस्, राम्रो निकास राख्नुहोस्, र रोग देखिएका बोट अलग गरी निरीक्षण गर्नुहोस्। रासायनिक विषादी प्रयोग गर्नुअघि नजिकको कृषि प्राविधिकबाट बालीको अवस्था र सिफारिस मात्र अनुसार सल्लाह लिनुहोस्।',
    sourceName: 'NARC राष्ट्रिय आलु अनुसन्धान कार्यक्रम सारांश (क्युरेटेड)',
    lastReviewedAt: '2026-01',
    language: 'bilingual',
  },
  {
    id: 'maize-fall-armyworm',
    title: 'मकैको फौजी कीरा र पात खाने कीरा निगरानी (Maize Fall Armyworm Scouting)',
    cropKeywords: ['मकै', 'maize', 'corn', 'makai'],
    topicKeywords: ['कीरा', 'फौजी', 'प्वाल', 'पात', 'गुभो', 'armyworm', 'pest', 'hole', 'worm', 'खाने'],
    content:
      'मकैको गुभोभित्र र पातमा अनियमित प्वाल तथा दानादार मलजस्तो अवशेष देखिए फौजी कीरा (Fall Armyworm) वा गवारोको सम्भावना हुन्छ। बिहान वा साँझमा खेतको नियमित अनुगमन गर्नुहोस्, प्रभावित बोटको संख्या नोट गर्नुहोस्, र अण्डा वा साना लार्भा हातले हटाएर नष्ट गर्न सकिन्छ। कीराको प्रकोप बढे स्थानीय कृषि शाखा वा ज्ञान केन्द्रमा तुरुन्त जानकारी गराउनुहोस्।',
    sourceName: 'कृषि विकास निर्देशनालय एकीकृत शत्रुजीव व्यवस्थापन (IPM) सारांश (क्युरेटेड)',
    lastReviewedAt: '2026-01',
    language: 'bilingual',
  },
  {
    id: 'wheat-rust-irrigation',
    title: 'गहुँको सिन्दुरे रोग र सिँचाइ तालिका (Wheat Rust & Irrigation Guidance)',
    cropKeywords: ['गहुँ', 'wheat', 'gahun'],
    topicKeywords: ['सिन्दुरे', 'पहेँलो', 'खैरो', 'धूलो', 'सिँचाइ', 'rust', 'yellow', 'water', 'irrigation'],
    content:
      'गहुँको पातमा पहेँलो वा खैरो धूलोजस्तो दाग देखिए सिन्दुरे रोगको सम्भावना रहन्छ। बाली लगाउने समयमा रोग-अवरोधक जात रोज्ने, अनावश्यक पानी जम्न नदिने र मुख्य वृद्धि चरणहरूमा (जरा निस्कने, गाँज हाल्ने, बाला लाग्ने) सन्तुलित सिँचाइ गर्ने गर्दा उत्पादन सुरक्षित हुन्छ। छिटो फैलिने लक्षण देखिए कृषि प्राविधिकलाई पातको स्पष्ट फोटोसहित देखाउनुहोस्।',
    sourceName: 'NARC राष्ट्रिय गहुँ अनुसन्धान कार्यक्रम सारांश (क्युरेटेड)',
    lastReviewedAt: '2026-01',
    language: 'bilingual',
  },
  {
    id: 'soil-nutrient-general',
    title: 'माटो स्वास्थ्य र पोषक तत्व कमीका सामान्य संकेत (Soil Health & Nutrient Checks)',
    cropKeywords: ['माटो', 'मल', 'soil', 'fertilizer', 'युरिया', 'कम्पोस्ट', 'बाली', 'crop'],
    topicKeywords: ['पहेँलो', 'कमजोर', 'नबढेको', 'मल', 'नाइट्रोजन', 'पोटास', 'कम्पोस्ट', 'yellow', 'stunted', 'growth', 'nutrient'],
    content:
      'तल्ला पुराना पात पहिले पहेँलो हुनु अक्सर नाइट्रोजन कमीसँग जोडिन्छ, तर पानी जम्नु, जरामा रोग वा माटोको अम्लीयता (pH) ले पनि उस्तै लक्षण देखाउन सक्छ। राम्रोसँग कुहिएको प्राङ्गारिक मल/कम्पोस्ट प्रयोग गर्नुहोस् र सकेसम्म माटो परीक्षण गराएर मात्र रासायनिक मलको मात्रा तय गर्नुहोस्।',
    sourceName: 'माटो तथा मल परीक्षण प्रयोगशाला सामान्य सल्लाह सारांश (क्युरेटेड)',
    lastReviewedAt: '2026-01',
    language: 'bilingual',
  },
  {
    id: 'mustard-aphid',
    title: 'तोरीमा लाही कीराको सुरक्षित निगरानी (Mustard Aphid Monitoring)',
    cropKeywords: ['तोरी', 'mustard', 'tori'],
    topicKeywords: ['लाही', 'कीरा', 'चोप', 'फूल', 'aphid', 'pest', 'sticky', 'कालो'],
    content:
      'फूल फुल्ने र कोसा लाग्ने समयमा तोरीमा लाही कीरा छिटो बढ्छ। बोटको टुप्पोमा कालो/हरियो स-साना कीरा झुण्डिएको देखिए मित्रकीरा (जस्तै लेडीबर्ड बिटल) को उपस्थितिलाई पनि हेर्नुहोस्। फूल फुलेको बेला मौरीलाई हानि हुने कडा विषादी नछर्नुहोस्; आवश्यक परे कृषि प्राविधिकसँग सुरक्षित विकल्प सोध्नुहोस्।',
    sourceName: 'IPM नेपाल कृषि विस्तार सारांश (क्युरेटेड)',
    lastReviewedAt: '2026-01',
    language: 'bilingual',
  },
  {
    id: 'citrus-greening-care',
    title: 'सुन्तला र अमिलो जातका बालीको सामान्य हेरचाह (Citrus Orchard Care)',
    cropKeywords: ['सुन्तला', 'कागती', 'citrus', 'orange', 'lemon', 'suntala'],
    topicKeywords: ['सुक्ने', 'पहेँलो', 'झर्ने', 'फल', 'कीरा', 'पात', 'drop', 'yellow', 'decline'],
    content:
      'सुन्तलाका बोटमा हाँगा सुक्ने, पात पहेँलो हुने वा फल झर्ने समस्या पानीको कमी, खराब निकास, जरा कुहिने रोग वा सिट्रस ग्रिनिङजस्ता कारणले हुन सक्छ। स्वस्थ प्रमाणित बिरुवा प्रयोग गर्नुहोस्, बोटको फेदमा पानी जम्न नदिनुहोस्, र सुकेका हाँगा सफा औजारले काँटछाँट गर्नुहोस्। शंकास्पद बोटको नमुना कृषि ज्ञान केन्द्रमा जाँच गराउनुहोस्।',
    sourceName: 'राष्ट्रिय सुन्तलाजात विकास केन्द्र सामान्य सल्लाह सारांश (क्युरेटेड)',
    lastReviewedAt: '2026-01',
    language: 'bilingual',
  },
];

export function retrieveKnowledge(queryText: string, cropName?: string): KnowledgeItem[] {
  const haystack = `${queryText} ${cropName ?? ''}`.toLowerCase();
  const scored = CURATED_KNOWLEDGE.map((item) => {
    let score = 0;
    for (const kw of item.cropKeywords) {
      if (haystack.includes(kw.toLowerCase())) score += 4;
    }
    for (const kw of item.topicKeywords) {
      if (haystack.includes(kw.toLowerCase())) score += 2;
    }
    return { item, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry) => entry.item);

  return scored;
}
