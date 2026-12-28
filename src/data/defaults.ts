import type {
  HourlyAlertRule,
  LifestyleLog,
  MeasurePhase,
  ReadingSource,
  ScreenTimeSettings,
  SymptomDef,
  UserProfile,
} from '../types';

export const PHASE_META: Record<
  MeasurePhase,
  { label: string; shortLabel: string; hint: string; targetNote: string }
> = {
  before: {
    label: 'Öncesi',
    shortLabel: 'Öncesi',
    hint: 'Hareket veya egzersize başlamadan önce 1 dakika dinlenip ölçün.',
    targetNote: 'İstirahat referansı (tipik: 60–100 atım/dk)',
  },
  after: {
    label: 'Sonrası',
    shortLabel: 'Sonrası',
    hint: 'Egzersiz, yürüyüş veya efor bitiminde hemen ölçün.',
    targetNote: 'Efor zirve nabzı',
  },
  recovery: {
    label: 'Toparlanma',
    shortLabel: 'Toparlanma',
    hint: 'Efor bittikten 1–2 dakika sonra oturarak tekrar ölçün.',
    targetNote: '1 dk düşüş (HRR) ≥ 12 atım olumlu kabul edilir',
  },
};

export const SOURCE_LABELS: Record<ReadingSource, string> = {
  'screen-sensor': 'Ekran İçi Sensör',
  'tap-bpm': 'Ritim Dokunuşu',
  smartwatch: 'Akıllı Saat (BLE)',
  manual: 'Manuel Giriş',
};

export const SYMPTOM_CATALOG: SymptomDef[] = [
  {
    id: 'chest-pain',
    label: 'Göğüs ağrısı veya baskı',
    description: 'Göğüs ortasında sıkışma, yanma veya ağır baskı hissi',
    severity: 'critical',
  },
  {
    id: 'left-arm',
    label: 'Sol kol / çene / sırta yayılan ağrı',
    description: 'Uyuşma veya ağrının kola, çeneye ya da kürek kemiğine vurması',
    severity: 'critical',
  },
  {
    id: 'shortness-breath',
    label: 'Ani nefes darlığı',
    description: 'Dinlenirken veya hafif eforda nefes almada belirgin güçlük',
    severity: 'critical',
  },
  {
    id: 'cold-sweat',
    label: 'Ani soğuk terleme',
    description: 'Belirgin sebep olmadan soğuk ter boşalması ve solgunluk',
    severity: 'critical',
  },
  {
    id: 'palpitations',
    label: 'Çarpıntı veya düzensiz atım',
    description: 'Kalbin hızlı, güçlü veya atlayarak çarptığını hissetme',
    severity: 'moderate',
  },
  {
    id: 'dizziness',
    label: 'Baş dönmesi veya göz kararması',
    description: 'Ayağa kalkarken veya aniden denge kaybı hissi',
    severity: 'moderate',
  },
  {
    id: 'nausea',
    label: 'Mide bulantısı / hazımsızlık',
    description: 'Açıklanamayan bulantı veya üst karın rahatsızlığı',
    severity: 'moderate',
  },
  {
    id: 'fatigue',
    label: 'Olağandışı halsizlik',
    description: 'Günlük rutin işlerde çabuk yorulma ve bitkinlik',
    severity: 'mild',
  },
  {
    id: 'headache',
    label: 'Baş ağrısı / ense gerginliği',
    description: 'Tansiyon yükselmesi veya susuzluğa eşlik eden ağrı',
    severity: 'mild',
  },
  {
    id: 'ankle-swelling',
    label: 'Ayak bileğinde şişlik',
    description: 'Akşam saatlerinde belirginleşen ödem',
    severity: 'mild',
  },
];

export const DIET_TAGS = [
  'Akdeniz tipi öğün',
  'Sebze ve yeşillik ağırlıklı',
  'Balık / Omega-3',
  'Tam tahıl ve bakliyat',
  'Kuruyemiş (tuzsuz)',
  'Aşırı tuzlu / paketli gıda',
  'Şekerli içecek / tatlı',
  'Geç saatte ağır yemek',
];

export const DEFAULT_LIFESTYLE: LifestyleLog = {
  waterMl: 1250,
  steps: 4200,
  sleepHours: 7,
  sleepQuality: 3,
  caffeineCups: 2,
  saltLevel: 'Orta',
  stressLevel: 2,
  smoking: false,
  dietTags: [],
  dietNotes: '',
  systolic: null,
  diastolic: null,
  weightKg: null,
};

export const DEFAULT_PROFILE: UserProfile = {
  name: '',
  age: 34,
  restingGoal: 68,
  conditions: '',
};

export const DEFAULT_SCREEN_TIME: ScreenTimeSettings = {
  dailyMinutesManual: 165,
  goalMinutes: 180,
  breakIntervalMinutes: 45,
  alertsEnabled: true,
};

export const DEFAULT_HOURLY_ALERTS: HourlyAlertRule[] = [
  { hour: 8, enabled: true, focus: 'Su', title: 'Güne Suyla Başlayın', message: '1 büyük bardak su için; sabah saatlerinde kan yoğunluğunu dengelemek kalbi destekler.' },
  { hour: 9, enabled: true, focus: 'Nabız', title: 'Sabah İstirahat Nabzı', message: 'Güne başlamadan Öncesi fazında ekran içi sensörle istirahat nabzınızı kaydedin.' },
  { hour: 10, enabled: true, focus: 'Hareket', title: '3 Dakika Ayağa Kalkın', message: 'Uzun süre oturmak dolaşımı yavaşlatır. Kısa bir yürüyüş ve esneme yapın.' },
  { hour: 11, enabled: true, focus: 'Ekran Molası', title: 'Göz ve Ekran Molası', message: '20 saniye uzağa bakın, omuzlarınızı gevşetin ve 3 derin nefes alın.' },
  { hour: 12, enabled: true, focus: 'Beslenme', title: 'Tuz ve Öğle Öğünü Kontrolü', message: 'Öğle yemeğinde tuz eklemeden önce tadın; sebze ve lif oranını artırın.' },
  { hour: 13, enabled: true, focus: 'Su', title: 'Öğle Sonrası Hidrasyon', message: 'Bir bardak su için ve yemek sonrası 10 dakika hafif tempoda yürüyün.' },
  { hour: 14, enabled: true, focus: 'Duruş', title: 'Duruş ve Boyun Gevşetme', message: 'Dik oturun, çenenizi hafif geri alın ve sırt kaslarınızı 30 saniye esnetin.' },
  { hour: 15, enabled: true, focus: 'Nefes', title: '4-7-8 Nefes Egzersizi', message: '4 sn nefes al, 7 sn tut, 8 sn yavaşça ver. Stres hormonlarını düşürür.' },
  { hour: 16, enabled: true, focus: 'Hareket', title: 'Kısa Dolaşım Molası', message: 'Oturma sürenizi bölün; ayak bileklerinizi çevirin ve birkaç dakika yürüyün.' },
  { hour: 17, enabled: true, focus: 'Su', title: 'Kafein Yerine Su', message: 'Geç saatte kafein nabzı ve uykuyu etkileyebilir. Su veya bitki çayı tercih edin.' },
  { hour: 18, enabled: true, focus: 'Nabız', title: 'Efor Sonrası / Toparlanma', message: 'Günlük yürüyüşünüzden sonra Sonrası ve 1 dk sonra Toparlanma nabzınızı ölçün.' },
  { hour: 19, enabled: true, focus: 'Beslenme', title: 'Hafif Akşam Öğünü', message: 'Kalp sağlığı için akşam yemeğini hafif tutun ve işlenmiş yağlardan kaçının.' },
  { hour: 20, enabled: true, focus: 'Ekran Molası', title: 'Akşam Ekran Azaltma', message: 'Telefon parlaklığını kısın; yoğun ekran süresi kalp hızı değişkenliğini etkileyebilir.' },
  { hour: 21, enabled: true, focus: 'Nefes', title: 'Günü Sakinleştirme', message: 'Belirti kontrolünüzü güncelleyin ve gün sonu Analiz Yap raporunu inceleyin.' },
  { hour: 22, enabled: true, focus: 'Duruş', title: 'Uyku Hazırlığı', message: 'Uykudan önce ekranı bırakın; kaliteli uyku kalp krizi riskini anlamlı ölçüde azaltır.' },
  { hour: 23, enabled: false, focus: 'Nabız', title: 'Gece Dinlenme Uyarısı', message: 'Dinlenmeye geçme vakti. Acil göğüs ağrısı veya nefes darlığında 112\'yi arayın.' },
];

export const FOCUS_OPTIONS: HourlyAlertRule['focus'][] = [
  'Su',
  'Hareket',
  'Nefes',
  'Duruş',
  'Beslenme',
  'Nabız',
  'Ekran Molası',
];
