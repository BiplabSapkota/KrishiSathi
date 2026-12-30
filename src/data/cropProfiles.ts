import type { CropRecordV2, Language } from '../types/krishi';

export interface CropStageDef {
  id: string;
  nameNe: string;
  nameEn: string;
  startPct: number;
  endPct: number;
  guidanceNe: string;
  guidanceEn: string;
  fertilizerWindow?: boolean;
}

export interface CropProfileDef {
  type: string;
  nameNe: string;
  nameEn: string;
  defaultDays: number;
  minDays: number;
  maxDays: number;
  accentBg: string;
  accentText: string;
  badgeColor: string;
  stages: CropStageDef[];
  harvestChecklist: Array<{ id: string; ne: string; en: string }>;
  typicalYieldPerRopaniKg: number;
}

export const CROP_PROFILES: CropProfileDef[] = [
  {
    type: 'tomato',
    nameNe: 'गोलभेडा',
    nameEn: 'Tomato',
    defaultDays: 95,
    minDays: 75,
    maxDays: 120,
    accentBg: 'bg-[#fdf1ef]',
    accentText: 'text-[#b43627]',
    badgeColor: '#c24130',
    typicalYieldPerRopaniKg: 1200,
    stages: [
      { id: 'land_prep', nameNe: 'जग्गा तयारी', nameEn: 'Land preparation', startPct: 0, endPct: 8, guidanceNe: 'खेत जोत्ने, राम्ररी पाकेको गोबरमल मिसाउने र निकास बनाउने।', guidanceEn: 'Prepare raised beds, incorporate well-rotted compost, and ensure drainage.' },
      { id: 'transplant', nameNe: 'बेर्ना सार्ने', nameEn: 'Transplanting', startPct: 8, endPct: 16, guidanceNe: '२५–३० दिनको स्वस्थ बेर्ना बेलुका सार्ने र हल्का सिँचाइ गर्ने।', guidanceEn: 'Transplant healthy seedlings in the late afternoon and irrigate lightly.' },
      { id: 'establishment', nameNe: 'स्थापना', nameEn: 'Establishment', startPct: 16, endPct: 28, guidanceNe: 'बिरुवा जरा समात्दैछ; माटोमा हल्का चिस्यान कायम राख्ने।', guidanceEn: 'Maintain even moisture while roots establish; scout for cutworms.', fertilizerWindow: true },
      { id: 'vegetative', nameNe: 'बढ्ने र थाङ्ग्रो', nameEn: 'Vegetative & staking', startPct: 28, endPct: 48, guidanceNe: 'थाङ्ग्रो दिने, अनावश्यक हाँगा (सकर) छाँट्ने र गोडमेल गर्ने।', guidanceEn: 'Stake plants, remove weak suckers, and weed around the root zone.', fertilizerWindow: true },
      { id: 'flowering', nameNe: 'फूल फुल्ने', nameEn: 'Flowering', startPct: 48, endPct: 68, guidanceNe: 'नियमित सिँचाइ राख्ने; पातमा पानी नजमाउने र ढुसी रोग निगरानी गर्ने।', guidanceEn: 'Keep irrigation steady without wetting foliage; watch for blight risk.', fertilizerWindow: true },
      { id: 'fruiting', nameNe: 'फल लाग्ने', nameEn: 'Fruit development', startPct: 68, endPct: 86, guidanceNe: 'फल फुल्ने र बढ्ने बेला हो; क्याल्सियम/चिस्यान सन्तुलन ध्यान दिने।', guidanceEn: 'Monitor fruit sizing and consistent moisture to prevent blossom-end rot.' },
      { id: 'harvest', nameNe: 'टिपाइ / भित्राउने', nameEn: 'Harvesting', startPct: 86, endPct: 100, guidanceNe: 'बजारको दूरी अनुसार रातो/हल्का गुलाबी फल टिप्ने।', guidanceEn: 'Pick at breaker-to-red stage depending on transport distance to market.' },
    ],
    harvestChecklist: [
      { id: 'color', ne: 'फलको रङ हल्का गुलाबी वा रातो भएको छ', en: 'Fruits show breaker/pink to red color' },
      { id: 'firm', ne: 'फल दब्याउँदा कडा र स्वस्थ देखिन्छ', en: 'Fruits feel firm and free of soft rot' },
      { id: 'crates', ne: 'टिप्ने टोकरी र सफा छायाँ तयार छ', en: 'Clean crates and shaded sorting area ready' },
    ],
  },
  {
    type: 'rice',
    nameNe: 'धान',
    nameEn: 'Rice (Paddy)',
    defaultDays: 135,
    minDays: 110,
    maxDays: 160,
    accentBg: 'bg-[#f1f6e9]',
    accentText: 'text-[#3c6e22]',
    badgeColor: '#4b862c',
    typicalYieldPerRopaniKg: 220,
    stages: [
      { id: 'land_prep', nameNe: 'हिलाउने र तयारी', nameEn: 'Puddling & prep', startPct: 0, endPct: 10, guidanceNe: 'आली मर्मत, खेत हिलाउने र प्राङ्गारिक मल प्रयोग गर्ने।', guidanceEn: 'Repair bunds, puddle soil well, and incorporate basal organic matter.' },
      { id: 'transplant', nameNe: 'रोपाइँ', nameEn: 'Transplanting', startPct: 10, endPct: 18, guidanceNe: '२०–२५ दिनको बेर्ना ठीक दूरीमा रोप्ने।', guidanceEn: 'Transplant young seedlings at recommended hill spacing.' },
      { id: 'tillering', nameNe: 'गाँज हाल्ने', nameEn: 'Tillering', startPct: 18, endPct: 45, guidanceNe: 'झार नियन्त्रण र हल्का पानी व्यवस्थापन गर्ने।', guidanceEn: 'Manage weeds and maintain shallow standing water for tillering.', fertilizerWindow: true },
      { id: 'panicle', nameNe: 'बाला पसाउने', nameEn: 'Panicle initiation', startPct: 45, endPct: 68, guidanceNe: 'पानी अभाव हुन नदिने; पातमा कीरा/धब्बा जाँच गर्ने।', guidanceEn: 'Avoid moisture stress; scout closely for stem borer and leaf blast.', fertilizerWindow: true },
      { id: 'flowering', nameNe: 'फूल फुल्ने / दुध पस्ने', nameEn: 'Flowering & milking', startPct: 68, endPct: 82, guidanceNe: 'यस बेला चिस्यान अति महत्त्वपूर्ण हुन्छ।', guidanceEn: 'Keep field moist during flowering and grain filling.' },
      { id: 'maturity', nameNe: 'पाक्ने अवस्था', nameEn: 'Maturity', startPct: 82, endPct: 92, guidanceNe: 'कटाईभन्दा १०–१४ दिन अघि पानी सुकाउने।', guidanceEn: 'Drain standing water 10–14 days before harvest.' },
      { id: 'harvest', nameNe: 'काट्ने / भित्राउने', nameEn: 'Harvesting', startPct: 92, endPct: 100, guidanceNe: 'बालाको ८०–८५% दाना सुनौलो भएपछि काट्ने।', guidanceEn: 'Harvest when 80–85% of grains on panicles turn golden.' },
    ],
    harvestChecklist: [
      { id: 'golden', ne: '८०% भन्दा बढी बाला सुनौलो भइसकेको छ', en: 'Over 80% of panicles turned golden yellow' },
      { id: 'drained', ne: 'खेतको पानी सुकाइएको छ', en: 'Field water has been drained' },
      { id: 'dry_weather', ne: 'सुकाउने र भण्डारणको तयारी छ', en: 'Clear weather & drying floor prepared' },
    ],
  },
  {
    type: 'potato',
    nameNe: 'आलु',
    nameEn: 'Potato',
    defaultDays: 100,
    minDays: 80,
    maxDays: 120,
    accentBg: 'bg-[#f8f1e4]',
    accentText: 'text-[#8a5718]',
    badgeColor: '#9c641f',
    typicalYieldPerRopaniKg: 750,
    stages: [
      { id: 'land_prep', nameNe: 'जग्गा तयारी', nameEn: 'Land preparation', startPct: 0, endPct: 10, guidanceNe: 'खेत राम्ररी खनजोत गरी ड्याङ बनाउने र निकास मिलाउने।', guidanceEn: 'Deeply loosen soil and prepare ridges with good drainage.' },
      { id: 'planting', nameNe: 'बीउ रोप्ने', nameEn: 'Tuber planting', startPct: 10, endPct: 18, guidanceNe: 'अङ्कुराएका स्वस्थ बीउ आलु रोप्ने।', guidanceEn: 'Plant healthy sprouted seed tubers at proper depth.' },
      { id: 'sprouting', nameNe: 'अङ्कुरण', nameEn: 'Emergence', startPct: 18, endPct: 32, guidanceNe: 'हल्का चिस्यान राख्ने र झार हटाउने।', guidanceEn: 'Keep soil lightly moist and control early weeds.' },
      { id: 'earthing', nameNe: 'उकेरा / माटो चढाउने', nameEn: 'Vegetative & earthing-up', startPct: 32, endPct: 55, guidanceNe: 'बिरुवा २०–२५ से.मी. भएपछि माटो चढाउने (उकेरा) गर्ने।', guidanceEn: 'Perform earthing-up to cover developing stolons and keep weeds down.', fertilizerWindow: true },
      { id: 'tuberization', nameNe: 'दाना लाग्ने / फुल्ने', nameEn: 'Tuber bulking', startPct: 55, endPct: 82, guidanceNe: 'आर्द्रता र तुसारोमा डढुवा (ब्लाइट) रोगको नियमित जाँच गर्ने।', guidanceEn: 'Scout closely for late blight during cool, humid evenings.' },
      { id: 'maturity', nameNe: 'बोक्रा कडा हुने', nameEn: 'Skin curing / maturity', startPct: 82, endPct: 92, guidanceNe: 'खन्नुअघि सिँचाइ बन्द गरी बोक्रा दह्रो हुन दिने।', guidanceEn: 'Stop irrigation before harvest so tuber skins firm up.' },
      { id: 'harvest', nameNe: 'आलु खन्ने', nameEn: 'Harvesting', startPct: 92, endPct: 100, guidanceNe: 'चोट नपारी आलु खन्ने र छायाँमा ओभानो पार्ने।', guidanceEn: 'Lift tubers carefully and cure in cool shade before bagging.' },
    ],
    harvestChecklist: [
      { id: 'vines', ne: 'पात र बोट सुकेर पहेँलो भइसकेको छ', en: 'Vines have dried and yellowed naturally' },
      { id: 'skin', ne: 'औंलाले घोट्दा बोक्रा उक्किँदैन', en: 'Skin does not rub off easily when pressed' },
      { id: 'dry_soil', ne: 'माटो ओभानो भएको बेला खन्ने योजना छ', en: 'Soil is dry enough for clean lifting' },
    ],
  },
  {
    type: 'maize',
    nameNe: 'मकै',
    nameEn: 'Maize',
    defaultDays: 115,
    minDays: 90,
    maxDays: 140,
    accentBg: 'bg-[#fdf6df]',
    accentText: 'text-[#8c6806]',
    badgeColor: '#b5880d',
    typicalYieldPerRopaniKg: 190,
    stages: [
      { id: 'land_prep', nameNe: 'जग्गा तयारी', nameEn: 'Land preparation', startPct: 0, endPct: 10, guidanceNe: 'जोताइ गरी प्राङ्गारिक मल मिसाउने।', guidanceEn: 'Plow and incorporate organic compost with good drainage.' },
      { id: 'sowing', nameNe: 'बीउ छर्ने', nameEn: 'Sowing', startPct: 10, endPct: 18, guidanceNe: 'लाइनमा उचित दूरी मिलाएर बीउ रोप्ने।', guidanceEn: 'Sow in lines with consistent plant spacing.' },
      { id: 'germination', nameNe: 'उम्रने अवस्था', nameEn: 'Germination', startPct: 18, endPct: 30, guidanceNe: 'गबारो र फौजी कीराको लक्षण बेलैमा हेर्ने।', guidanceEn: 'Monitor seedling emergence and scout for fall armyworm.' },
      { id: 'vegetative', nameNe: 'घुँडासम्म बढ्ने', nameEn: 'Vegetative growth', startPct: 30, endPct: 55, guidanceNe: 'पहिलो गोडमेल र माटो चढाउने काम गर्ने।', guidanceEn: 'Weed thoroughly and earth up around stalks.', fertilizerWindow: true },
      { id: 'tasseling', nameNe: 'झुङ्गा / जुँगा आउने', nameEn: 'Tasseling & silking', startPct: 55, endPct: 72, guidanceNe: 'पानी अभाव नहोस्; परागसेचनको संवेदनशील समय हो।', guidanceEn: 'Avoid water stress during tasseling and silking.', fertilizerWindow: true },
      { id: 'grain_fill', nameNe: 'दाना भरिने', nameEn: 'Grain filling', startPct: 72, endPct: 88, guidanceNe: 'बाँदर/चरा र रोगबाट घोगा जोगाउने।', guidanceEn: 'Protect developing ears from pests, lodging, and rot.' },
      { id: 'harvest', nameNe: 'भाँच्ने / भित्राउने', nameEn: 'Harvesting', startPct: 88, endPct: 100, guidanceNe: 'घोगाको खोस्टा सुकेपछि भाँच्ने र घाममा सुकाउने।', guidanceEn: 'Harvest once husks dry and dry cobs thoroughly before storage.' },
    ],
    harvestChecklist: [
      { id: 'husk', ne: 'घोगाको खोस्टा खैरो र सुख्खा छ', en: 'Ear husks are dry and papery' },
      { id: 'kernel', ne: 'दाना नङले दबाउँदा कडा छ', en: 'Kernels feel firm and dented' },
      { id: 'storage', ne: 'राम्ररी सुकाएर थन्क्याउने व्यवस्था छ', en: 'Dry storage sacks/cribs ready' },
    ],
  },
  {
    type: 'cauliflower',
    nameNe: 'काउली',
    nameEn: 'Cauliflower',
    defaultDays: 85,
    minDays: 65,
    maxDays: 110,
    accentBg: 'bg-[#eff5f1]',
    accentText: 'text-[#286140]',
    badgeColor: '#2f7a4f',
    typicalYieldPerRopaniKg: 950,
    stages: [
      { id: 'land_prep', nameNe: 'जग्गा तयारी', nameEn: 'Land preparation', startPct: 0, endPct: 10, guidanceNe: 'खेत जोती गोबरमल र निकास व्यवस्था गर्ने।', guidanceEn: 'Prepare fine tilth soil with compost and drainage furrows.' },
      { id: 'transplant', nameNe: 'बेर्ना रोपाइँ', nameEn: 'Transplanting', startPct: 10, endPct: 20, guidanceNe: 'उचित दूरीमा बेर्ना सारेर पानी दिने।', guidanceEn: 'Transplant seedlings with even spacing and light irrigation.' },
      { id: 'establishment', nameNe: 'स्थापना', nameEn: 'Establishment', startPct: 20, endPct: 34, guidanceNe: 'चिस्यान कायम राख्दै मरेका बेर्ना बदल्ने।', guidanceEn: 'Keep soil evenly moist and replace any missing seedlings.' },
      { id: 'vegetative', nameNe: 'पात फैलने', nameEn: 'Vegetative growth', startPct: 34, endPct: 62, guidanceNe: 'गोडमेल गर्ने र कीराको निगरानी गर्ने।', guidanceEn: 'Weed around plants and scout undersides of leaves for caterpillars.', fertilizerWindow: true },
      { id: 'curd_init', nameNe: 'फूल (कर्ड) पलाउने', nameEn: 'Curd initiation', startPct: 62, endPct: 84, guidanceNe: 'कर्ड सेतो राख्न बाहिरी पातले हल्का ढाक्ने।', guidanceEn: 'Maintain even moisture; blanch curds loosely with outer leaves if needed.' },
      { id: 'harvest', nameNe: 'काट्ने / बजार पठाउने', nameEn: 'Harvesting', startPct: 84, endPct: 100, guidanceNe: 'कर्ड कस्सिएकै बेला बिहान काट्ने।', guidanceEn: 'Cut compact white curds in cool morning hours.' },
    ],
    harvestChecklist: [
      { id: 'compact', ne: 'काउलीको फूल कस्सिएको र सेतो छ', en: 'Curd is tight, compact, and bright white' },
      { id: 'leaves', ne: 'सुरक्षाका लागि ३–४ वटा भित्री पात राखिनेछ', en: 'Will leave inner wrapper leaves to prevent bruising' },
    ],
  },
  {
    type: 'cabbage',
    nameNe: 'बन्दाकोभी',
    nameEn: 'Cabbage',
    defaultDays: 85,
    minDays: 70,
    maxDays: 105,
    accentBg: 'bg-[#eef6ee]',
    accentText: 'text-[#2b6830]',
    badgeColor: '#367d3d',
    typicalYieldPerRopaniKg: 1300,
    stages: [
      { id: 'land_prep', nameNe: 'जग्गा तयारी', nameEn: 'Land preparation', startPct: 0, endPct: 10, guidanceNe: 'मलिलो माटो तयार गरी निकास मिलाउने।', guidanceEn: 'Incorporate organic matter and prepare raised beds.' },
      { id: 'transplant', nameNe: 'बेर्ना सार्ने', nameEn: 'Transplanting', startPct: 10, endPct: 20, guidanceNe: 'बेर्ना रोपेपछि तुरुन्त हल्का सिँचाइ गर्ने।', guidanceEn: 'Transplant healthy seedlings and water gently.' },
      { id: 'vegetative', nameNe: 'पात विकास', nameEn: 'Leaf growth', startPct: 20, endPct: 55, guidanceNe: 'गोडमेल र लाही/पुतली कीराको निगरानी गर्ने।', guidanceEn: 'Weed and scout for aphids and diamondback moth.', fertilizerWindow: true },
      { id: 'head_form', nameNe: 'गाँठा (हेड) बन्ने', nameEn: 'Head formation', startPct: 55, endPct: 86, guidanceNe: 'नियमित सिँचाइ राख्ने ताकि बन्दा नफाटोस्।', guidanceEn: 'Keep watering uniform to avoid head splitting.' },
      { id: 'harvest', nameNe: 'भित्राउने', nameEn: 'Harvesting', startPct: 86, endPct: 100, guidanceNe: 'गाँठो कडा भएपछि काट्ने।', guidanceEn: 'Harvest when heads feel firm and full.' },
    ],
    harvestChecklist: [
      { id: 'firm_head', ne: 'बन्दाको गाँठो कडा र भरिएको छ', en: 'Heads are firm and heavy when gently squeezed' },
      { id: 'no_split', ne: 'कुनै फाटेको वा सडेको पात छैन', en: 'No splitting or inner rot observed' },
    ],
  },
  {
    type: 'wheat',
    nameNe: 'गहुँ',
    nameEn: 'Wheat',
    defaultDays: 125,
    minDays: 110,
    maxDays: 145,
    accentBg: 'bg-[#f8f2e2]',
    accentText: 'text-[#876015]',
    badgeColor: '#ab7a1d',
    typicalYieldPerRopaniKg: 170,
    stages: [
      { id: 'land_prep', nameNe: 'जग्गा तयारी', nameEn: 'Land preparation', startPct: 0, endPct: 10, guidanceNe: 'चिस्यान बचाउँदै जोताइ गर्ने।', guidanceEn: 'Prepare soil while conserving residual moisture.' },
      { id: 'sowing', nameNe: 'छर्ने', nameEn: 'Sowing', startPct: 10, endPct: 18, guidanceNe: 'उचित गहिराइमा बीउ छर्ने।', guidanceEn: 'Sow seed at uniform depth and row spacing.' },
      { id: 'cri', nameNe: 'जरा पलाउने (CRI)', nameEn: 'Crown root initiation', startPct: 18, endPct: 30, guidanceNe: 'रोपेको करिब २१ दिनमा सिँचाइको महत्त्वपूर्ण अवस्था।', guidanceEn: 'Key first irrigation window around 21 days after sowing.', fertilizerWindow: true },
      { id: 'tillering', nameNe: 'गाँज हाल्ने', nameEn: 'Tillering', startPct: 30, endPct: 52, guidanceNe: 'झार नियन्त्रण र खैरे रोग/सिन्दुरे रोग जाँच गर्ने।', guidanceEn: 'Control weeds and monitor for yellow/brown rust.', fertilizerWindow: true },
      { id: 'heading', nameNe: 'बाला निस्कने', nameEn: 'Heading & flowering', startPct: 52, endPct: 75, guidanceNe: 'बाला निस्कने बेला चिस्यान नटुटोस्।', guidanceEn: 'Avoid drought stress during heading and flowering.' },
      { id: 'grain_fill', nameNe: 'दाना भरिने', nameEn: 'Grain filling', startPct: 75, endPct: 90, guidanceNe: 'हवाहुरी र असिना जोखिममा निगरानी राख्ने।', guidanceEn: 'Monitor weather alerts for hail or lodging.' },
      { id: 'harvest', nameNe: 'काट्ने / भित्राउने', nameEn: 'Harvesting', startPct: 90, endPct: 100, guidanceNe: 'दाना कडा र सुनौलो भएपछि काट्ने।', guidanceEn: 'Harvest when grain is hard and straw golden.' },
    ],
    harvestChecklist: [
      { id: 'straw', ne: 'पराल र बाला सुनौलो सुख्खा छ', en: 'Straw and spikes are dry golden yellow' },
      { id: 'grain', ne: 'दाना चपाउँदा/दबाउँदा कडा छ', en: 'Grains are hard with low moisture' },
    ],
  },
  {
    type: 'onion',
    nameNe: 'प्याज',
    nameEn: 'Onion',
    defaultDays: 120,
    minDays: 100,
    maxDays: 145,
    accentBg: 'bg-[#f6eef5]',
    accentText: 'text-[#73326b]',
    badgeColor: '#8d3f83',
    typicalYieldPerRopaniKg: 800,
    stages: [
      { id: 'land_prep', nameNe: 'जग्गा तयारी', nameEn: 'Land preparation', startPct: 0, endPct: 10, guidanceNe: 'हल्का र पानी निकास हुने माटो तयार गर्ने।', guidanceEn: 'Prepare fine, well-drained beds rich in compost.' },
      { id: 'transplant', nameNe: 'बेर्ना सार्ने', nameEn: 'Transplanting', startPct: 10, endPct: 20, guidanceNe: 'धेरै गहिरो नपारी बेर्ना रोप्ने।', guidanceEn: 'Transplant shallowly so bulbs expand evenly.' },
      { id: 'vegetative', nameNe: 'पात वृद्धि', nameEn: 'Leaf growth', startPct: 20, endPct: 55, guidanceNe: 'गोडमेल गर्ने र थ्रिप्स कीराको निगरानी राख्ने।', guidanceEn: 'Keep beds weed-free and scout for thrips damage.', fertilizerWindow: true },
      { id: 'bulbing', nameNe: 'गानो बढ्ने', nameEn: 'Bulb development', startPct: 55, endPct: 86, guidanceNe: 'हल्का नियमित सिँचाइ दिने; पात ढलेपछि रोक्ने।', guidanceEn: 'Irrigate evenly until tops begin to fall over.' },
      { id: 'harvest', nameNe: 'उखेल्ने / भित्राउने', nameEn: 'Harvesting & curing', startPct: 86, endPct: 100, guidanceNe: '५०%+ पात ढलेपछि उखेलेर सुकाउने।', guidanceEn: 'Lift once 50%+ tops fall and cure in dry airflow.' },
    ],
    harvestChecklist: [
      { id: 'tops', ne: 'आधाभन्दा बढी बोटको घाँटी नरम भई ढलेको छ', en: 'Over half of onion tops have fallen naturally' },
      { id: 'curing', ne: 'सुकाउन र हावा चल्ने ठाउँ तयार छ', en: 'Dry, airy curing spot prepared' },
    ],
  },
  {
    type: 'chili',
    nameNe: 'अकबरे खुर्सानी',
    nameEn: 'Akabare / Chili',
    defaultDays: 110,
    minDays: 90,
    maxDays: 150,
    accentBg: 'bg-[#fdf1eb]',
    accentText: 'text-[#a33d15]',
    badgeColor: '#c2491b',
    typicalYieldPerRopaniKg: 450,
    stages: [
      { id: 'land_prep', nameNe: 'जग्गा तयारी', nameEn: 'Land preparation', startPct: 0, endPct: 10, guidanceNe: 'पानी नजम्ने ड्याङ र राम्ररी पाकेको मल तयार गर्ने।', guidanceEn: 'Build raised beds with excellent drainage.' },
      { id: 'transplant', nameNe: 'बेर्ना सार्ने', nameEn: 'Transplanting', startPct: 10, endPct: 20, guidanceNe: 'साँझपख बेर्ना रोपेर छायाँ/चिस्यान मिलाउने।', guidanceEn: 'Transplant in late afternoon and water gently.' },
      { id: 'vegetative', nameNe: 'बोट विकास', nameEn: 'Vegetative growth', startPct: 20, endPct: 45, guidanceNe: 'मल्चिङ र पात दोब्रिने रोग/माइटको जाँच गर्ने।', guidanceEn: 'Mulch beds and watch closely for leaf curl and mites.', fertilizerWindow: true },
      { id: 'flowering', nameNe: 'फूल फुल्ने', nameEn: 'Flowering', startPct: 45, endPct: 68, guidanceNe: 'अत्यधिक पानी नजम्ने गरी सन्तुलित सिँचाइ गर्ने।', guidanceEn: 'Keep moisture balanced to reduce flower drop.' },
      { id: 'fruiting', nameNe: 'फल लाग्ने', nameEn: 'Fruit development', startPct: 68, endPct: 86, guidanceNe: 'फल कुहिने र डढुवा रोगबाट बचाउने।', guidanceEn: 'Ensure airflow and remove any rotting pods promptly.' },
      { id: 'harvest', nameNe: 'टिपाइ', nameEn: 'Harvesting', startPct: 86, endPct: 100, guidanceNe: 'बजारको माग अनुसार हरियो वा रातो टिप्ने।', guidanceEn: 'Pick mature green or bright red pods regularly.' },
    ],
    harvestChecklist: [
      { id: 'glossy', ne: 'खुर्सानी चम्किलो र पूर्ण आकारको छ', en: 'Pods are glossy and fully sized' },
      { id: 'gloves', ne: 'टिप्ने बेला हात सुरक्षाको व्यवस्था छ', en: 'Gloves/clean basket ready for picking' },
    ],
  },
  {
    type: 'ginger',
    nameNe: 'अदुवा',
    nameEn: 'Ginger',
    defaultDays: 240,
    minDays: 210,
    maxDays: 270,
    accentBg: 'bg-[#f6f1e6]',
    accentText: 'text-[#7c5821]',
    badgeColor: '#916728',
    typicalYieldPerRopaniKg: 600,
    stages: [
      { id: 'land_prep', nameNe: 'जग्गा तयारी', nameEn: 'Land preparation', startPct: 0, endPct: 8, guidanceNe: 'छायाँ/निकास हुने मलिलो माटो र मल्चिङ तयार गर्ने।', guidanceEn: 'Prepare raised beds and collect leaf mulch.' },
      { id: 'planting', nameNe: 'गाना रोप्ने', nameEn: 'Rhizome planting', startPct: 8, endPct: 18, guidanceNe: 'रोगमुक्त अदुवाको बीउ रोपेर पत्करले छोप्ने।', guidanceEn: 'Plant healthy rhizomes and mulch immediately.' },
      { id: 'sprouting', nameNe: 'अङ्कुरण', nameEn: 'Sprouting', startPct: 18, endPct: 32, guidanceNe: 'झार नियन्त्रण र निकास खुल्ला राख्ने।', guidanceEn: 'Keep drainage open to prevent rhizome rot.' },
      { id: 'vegetative', nameNe: 'डाँठ र पात वृद्धि', nameEn: 'Vegetative flush', startPct: 32, endPct: 68, guidanceNe: 'गोडमेल गरी हल्का माटो चढाउने।', guidanceEn: 'Weed gently, earth up, and renew mulch.', fertilizerWindow: true },
      { id: 'rhizome_dev', nameNe: 'गाना मोटाउने', nameEn: 'Rhizome enlargement', startPct: 68, endPct: 90, guidanceNe: 'पात पहेँलो भएर सुक्ने लक्षण हेर्ने।', guidanceEn: 'Watch for rot patches during monsoon; keep beds drained.' },
      { id: 'harvest', nameNe: 'अदुवा खन्ने', nameEn: 'Harvesting', startPct: 90, endPct: 100, guidanceNe: 'पात सुकेपछि खन्ने र माटो सफा गरी भण्डारण गर्ने।', guidanceEn: 'Harvest when tops dry down; cure cleanly.' },
    ],
    harvestChecklist: [
      { id: 'dry_tops', ne: 'पात र डाँठ सुकेर ढलेका छन्', en: 'Foliage has yellowed and dried down' },
      { id: 'firm_rhizome', ne: 'गाना कडा र सुगन्धित छ', en: 'Rhizomes are plump and firm' },
    ],
  },
  {
    type: 'other',
    nameNe: 'अन्य बाली',
    nameEn: 'Other Crop',
    defaultDays: 100,
    minDays: 30,
    maxDays: 365,
    accentBg: 'bg-[#eef4f0]',
    accentText: 'text-[#1b6b44]',
    badgeColor: '#1b6b44',
    typicalYieldPerRopaniKg: 400,
    stages: [
      { id: 'land_prep', nameNe: 'जग्गा तयारी', nameEn: 'Land preparation', startPct: 0, endPct: 10, guidanceNe: 'खेत तयार गरी मल र निकास मिलाउने।', guidanceEn: 'Prepare soil with organic matter and drainage.' },
      { id: 'sowing', nameNe: 'रोपाइँ / छर्ने', nameEn: 'Sowing / planting', startPct: 10, endPct: 20, guidanceNe: 'स्वस्थ बीउ वा बेर्ना रोप्ने।', guidanceEn: 'Plant healthy seed or seedlings.' },
      { id: 'establishment', nameNe: 'स्थापना', nameEn: 'Germination & establishment', startPct: 20, endPct: 35, guidanceNe: 'हल्का चिस्यान र सुरक्षा राख्ने।', guidanceEn: 'Maintain even moisture during establishment.' },
      { id: 'vegetative', nameNe: 'बढ्ने अवस्था', nameEn: 'Vegetative growth', startPct: 35, endPct: 58, guidanceNe: 'गोडमेल र पोषण निगरानी गर्ने।', guidanceEn: 'Weed and monitor growth vigor.', fertilizerWindow: true },
      { id: 'flowering', nameNe: 'फूल फुल्ने', nameEn: 'Flowering', startPct: 58, endPct: 74, guidanceNe: 'पानी सन्तुलन र कीरा निगरानी गर्ने।', guidanceEn: 'Keep moisture steady and scout for pests.' },
      { id: 'fruiting', nameNe: 'फल / दाना विकास', nameEn: 'Fruiting / grain dev', startPct: 74, endPct: 88, guidanceNe: 'रोग र मौसम जोखिममा ध्यान दिने।', guidanceEn: 'Watch weather risks and crop health.' },
      { id: 'harvest', nameNe: 'भित्राउने', nameEn: 'Harvesting', startPct: 88, endPct: 100, guidanceNe: 'परिपक्व भएपछि उचित समयमा भित्राउने।', guidanceEn: 'Harvest when crop reaches maturity.' },
    ],
    harvestChecklist: [
      { id: 'mature', ne: 'बाली परिपक्व देखिन्छ', en: 'Crop appears mature for harvesting' },
      { id: 'dry', ne: 'भित्राउन अनुकूल मौसम र सामग्री छ', en: 'Weather and crates/sacks are ready' },
    ],
  },
];

export function getCropProfile(cropType: string): CropProfileDef {
  return CROP_PROFILES.find((c) => c.type === cropType) ?? CROP_PROFILES[CROP_PROFILES.length - 1];
}

export function getStageLabel(cropType: string, stageId: string, lang: Language): string {
  const profile = getCropProfile(cropType);
  const found = profile.stages.find((s) => s.id === stageId);
  if (!found) return stageId;
  return lang === 'ne' ? found.nameNe : found.nameEn;
}

export function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setDate(d.getDate() + Math.round(days));
  return d.toISOString().slice(0, 10);
}

export function daysBetweenToday(isoDate: string): number {
  const planted = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(planted.getTime())) return 0;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((today.getTime() - planted.getTime()) / (1000 * 60 * 60 * 24)));
}

export function estimateStageForDays(cropType: string, daysElapsed: number, durationDays: number): CropStageDef {
  const profile = getCropProfile(cropType);
  const pct = Math.max(0, Math.min(100, (daysElapsed / Math.max(1, durationDays)) * 100));
  const match = profile.stages.find((s) => pct >= s.startPct && pct <= s.endPct);
  return match ?? profile.stages[profile.stages.length - 1];
}

export interface ComputedCropProgress {
  profile: CropProfileDef;
  daysSincePlanting: number;
  progressPct: number;
  estimatedStage: CropStageDef;
  activeStage: CropStageDef;
  activeStageIndex: number;
  estimatedHarvestDate: string;
  harvestRangeStart: string;
  harvestRangeEnd: string;
  daysRemaining: number;
  approachingHarvest: boolean;
  overdueHarvest: boolean;
  estimatedYieldKg: number;
}

export function areaToRopani(value: number, unit: 'ropani' | 'bigha' | 'hectare'): number {
  if (unit === 'bigha') return value * 13.31;
  if (unit === 'hectare') return value * 19.65;
  return value;
}

export function computeCropProgress(crop: CropRecordV2): ComputedCropProgress {
  const profile = getCropProfile(crop.cropType);
  const duration = Math.max(15, crop.expectedDurationDays || profile.defaultDays);
  const daysSincePlanting = daysBetweenToday(crop.plantingDate);
  const progressPct = Math.max(0, Math.min(100, Math.round((daysSincePlanting / duration) * 100)));
  const estimatedStage = estimateStageForDays(crop.cropType, daysSincePlanting, duration);

  const confirmedStage = crop.stageConfirmed
    ? profile.stages.find((s) => s.id === crop.stageId)
    : undefined;
  const activeStage = confirmedStage ?? estimatedStage;
  const activeStageIndex = Math.max(0, profile.stages.findIndex((s) => s.id === activeStage.id));

  const estimatedHarvestDate = crop.estimatedHarvestDate || addDaysIso(crop.plantingDate, duration);
  const harvestRangeStart = addDaysIso(estimatedHarvestDate, -5);
  const harvestRangeEnd = crop.estimatedHarvestRangeEnd || addDaysIso(estimatedHarvestDate, 7);

  const harvestDateObj = new Date(`${estimatedHarvestDate}T00:00:00`);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysRemaining = Number.isNaN(harvestDateObj.getTime())
    ? Math.max(0, duration - daysSincePlanting)
    : Math.round((harvestDateObj.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  const approachingHarvest = crop.status === 'active' && daysRemaining <= 14 && daysRemaining >= -7;
  const overdueHarvest = crop.status === 'active' && daysRemaining < -7;

  const estimatedYieldKg =
    crop.estimatedYieldKg && crop.estimatedYieldKg > 0
      ? crop.estimatedYieldKg
      : Math.round(areaToRopani(crop.areaValue || 0, crop.areaUnit) * profile.typicalYieldPerRopaniKg);

  return {
    profile,
    daysSincePlanting,
    progressPct,
    estimatedStage,
    activeStage,
    activeStageIndex,
    estimatedHarvestDate,
    harvestRangeStart,
    harvestRangeEnd,
    daysRemaining,
    approachingHarvest,
    overdueHarvest,
    estimatedYieldKg,
  };
}
