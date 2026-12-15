import { images } from './images';

export type ChapterTheme = { bg: string; accent: string };

export type Chapter = {
  id: string;
  title: string;
  intro: string;
  collection: string;
  subcategory: string;
  cover: string;
  theme: ChapterTheme;
  /** ISO dates; `end` set for multi-day campaigns */
  start: string;
  end?: string;
  featured?: boolean;
  popular?: boolean;
  timeline: { year: string; text: string }[];
  stats: { value: string; label: string }[];
};

export const chapterCollections = [
  { id: 'national', label: 'জাতীয় দিবস', subs: ['স্বাধীনতা দিবস', 'বিজয় দিবস', 'ভাষা দিবস', 'জাতীয় ইতিহাস ও ঐতিহ্য'] },
  { id: 'international', label: 'আন্তর্জাতিক দিবস', subs: ['আন্তর্জাতিক নারী দিবস', 'বিশ্ব পরিবেশ দিবস', 'বিশ্ব মানবাধিকার দিবস', 'আন্তর্জাতিক মাতৃভাষা দিবস'] },
  { id: 'festival', label: 'উৎসব ও উদযাপন', subs: ['বাংলা নববর্ষ', 'ঈদ আয়োজন', 'দুর্গাপূজা', 'সাংস্কৃতিক উৎসব'] },
  { id: 'campaign', label: 'বিশেষ ক্যাম্পেইন', subs: ['সামাজিক সচেতনতা', 'পরিবেশ ও জলবায়ু', 'জনস্বাস্থ্য সচেতনতা', 'শিক্ষা ও তরুণ প্রজন্ম', 'মানবিক উদ্যোগ'] },
  { id: 'history', label: 'ঐতিহাসিক ও বিশেষ আয়োজন', subs: ['ঐতিহাসিক ঘটনা', 'গুরুত্বপূর্ণ ব্যক্তিত্ব', 'ঐতিহ্য ও সংস্কৃতি', 'বিশেষ স্মরণ', 'সমসাময়িক গুরুত্বপূর্ণ বিষয়'] },
];

const defaultTimeline = [
  { year: '১৯৫২', text: 'ভাষার দাবিতে রাজপথে ছাত্র-জনতা।' },
  { year: '১৯৬৯', text: 'গণ-অভ্যুত্থানে বদলে যায় রাজনীতির গতিপথ।' },
  { year: '১৯৭১', text: 'নয় মাসের মুক্তিযুদ্ধ, স্বাধীন বাংলাদেশের জন্ম।' },
];

export const chapters: Chapter[] = [
  {
    id: 'victory-55',
    title: 'বিজয়ের ৫৫ বছর: যুদ্ধদিনের স্মৃতি, আজকের বাংলাদেশ',
    intro: 'মুক্তিযোদ্ধাদের কণ্ঠে একাত্তরের দিনলিপি, আর্কাইভের দুর্লভ ছবি আর ৫৫ বছরে বদলে যাওয়া দেশের হিসাব — এক জায়গায়।',
    collection: 'national', subcategory: 'বিজয় দিবস', cover: images.victory,
    theme: { bg: '#123d2c', accent: '#e0473b' }, start: '2026-12-16', featured: true, popular: true,
    timeline: [
      { year: '২৫ মার্চ ১৯৭১', text: 'অপারেশন সার্চলাইট, শুরু হয় গণহত্যা।' },
      { year: '২৬ মার্চ ১৯৭১', text: 'স্বাধীনতার ঘোষণা।' },
      { year: '৩ ডিসেম্বর ১৯৭১', text: 'যৌথ বাহিনীর সর্বাত্মক অভিযান।' },
      { year: '১৬ ডিসেম্বর ১৯৭১', text: 'রেসকোর্স ময়দানে আত্মসমর্পণ, বিজয়।' },
    ],
    stats: [{ value: '৯ মাস', label: 'মুক্তিযুদ্ধের স্থায়িত্ব' }, { value: '১১টি', label: 'সেক্টর' }, { value: '৫৫ বছর', label: 'স্বাধীনতার পথচলা' }],
  },
  {
    id: 'climate-coast',
    title: 'বদলে যাওয়া উপকূল: জলবায়ু সংকটের মুখোমুখি',
    intro: 'লবণাক্ততা, ঘূর্ণিঝড় আর বাস্তুচ্যুতি — উপকূলের ১৯ জেলার মানুষের গল্প ও সমাধানের খোঁজে তিন মাসের বিশেষ আয়োজন।',
    collection: 'campaign', subcategory: 'পরিবেশ ও জলবায়ু', cover: images.paddy,
    theme: { bg: '#0b4a63', accent: '#2bb3d6' }, start: '2026-10-01', end: '2026-12-31', popular: true,
    timeline: [{ year: '১৯৭০', text: 'ভোলা ঘূর্ণিঝড়।' }, { year: '২০০৭', text: 'সিডর।' }, { year: '২০০৯', text: 'আইলা।' }, { year: '২০২০', text: 'আম্পান।' }],
    stats: [{ value: '১৯', label: 'উপকূলীয় জেলা' }, { value: '১০ লাখ+', label: 'হেক্টর লবণাক্ত জমি' }, { value: '৩.৫ কোটি', label: 'ঝুঁকিতে থাকা মানুষ' }],
  },
  {
    id: 'dengue-aware',
    title: 'মশা নয়, অবহেলা মারে: ডেঙ্গু সচেতনতা',
    intro: 'ঘরে ঘরে প্রতিরোধের সহজ উপায়, হাসপাতালের প্রস্তুতি আর পরিসংখ্যানের বাস্তবতা।',
    collection: 'campaign', subcategory: 'জনস্বাস্থ্য সচেতনতা', cover: images.hospital,
    theme: { bg: '#3b2a4f', accent: '#f0b429' }, start: '2026-07-01', end: '2026-11-30',
    timeline: [{ year: '২০০০', text: 'প্রথম বড় প্রাদুর্ভাব।' }, { year: '২০১৯', text: 'রেকর্ড সংক্রমণ।' }, { year: '২০২৩', text: 'সর্বোচ্চ মৃত্যু।' }],
    stats: [{ value: '৭', label: 'প্রতিরোধের সহজ ধাপ' }, { value: '৬৪', label: 'জেলায় সংক্রমণ' }],
  },
  {
    id: 'human-rights-day',
    title: 'মানবাধিকার: কাগজে নয়, জীবনে',
    intro: 'বিশ্ব মানবাধিকার দিবসে মতপ্রকাশ, ন্যায়বিচার ও নিরাপত্তার অধিকার নিয়ে বিশেষ আয়োজন।',
    collection: 'international', subcategory: 'বিশ্ব মানবাধিকার দিবস', cover: images.protest,
    theme: { bg: '#1f2a33', accent: '#2bb3d6' }, start: '2026-12-10',
    timeline: [{ year: '১৯৪৮', text: 'মানবাধিকারের সর্বজনীন ঘোষণাপত্র গৃহীত।' }, { year: '১৯৭২', text: 'বাংলাদেশের সংবিধানে মৌলিক অধিকার।' }],
    stats: [{ value: '৩০', label: 'ঘোষণাপত্রের অনুচ্ছেদ' }],
  },
  {
    id: 'ekushey',
    title: 'অমর একুশে: ভাষার জন্য, মানুষের জন্য',
    intro: 'শহীদ মিনারের প্রভাতফেরি থেকে বিশ্বের মাতৃভাষা রক্ষার আন্দোলন — একুশের বিশেষ আয়োজন।',
    collection: 'national', subcategory: 'ভাষা দিবস', cover: images.shaheedMinar,
    theme: { bg: '#1a1a1a', accent: '#d64541' }, start: '2026-02-21', popular: true,
    timeline: [{ year: '১৯৪৮', text: 'রাষ্ট্রভাষা প্রশ্নে প্রথম প্রতিবাদ।' }, { year: '১৯৫২', text: '২১ ফেব্রুয়ারি, গুলিতে শহীদ সালাম, বরকত, রফিক, জব্বার।' }, { year: '১৯৯৯', text: 'ইউনেসকোর আন্তর্জাতিক মাতৃভাষা দিবস ঘোষণা।' }],
    stats: [{ value: '১৯৫২', label: 'ভাষা আন্দোলন' }, { value: '১৯৯৯', label: 'ইউনেসকো স্বীকৃতি' }],
  },
  {
    id: 'boishakh-1433',
    title: 'এসো হে বৈশাখ: নববর্ষ ১৪৩৩',
    intro: 'মঙ্গল শোভাযাত্রার রং, হালখাতার ঐতিহ্য আর পান্তা-ইলিশের গল্প।',
    collection: 'festival', subcategory: 'বাংলা নববর্ষ', cover: images.boishakh,
    theme: { bg: '#8a2a1c', accent: '#f6c445' }, start: '2026-04-14', popular: true,
    timeline: [{ year: '১৫৮৪', text: 'সম্রাট আকবরের সময়ে বাংলা সনের প্রবর্তন।' }, { year: '১৯৮৯', text: 'প্রথম মঙ্গল শোভাযাত্রা।' }, { year: '২০১৬', text: 'ইউনেসকোর বিমূর্ত সাংস্কৃতিক ঐতিহ্যের স্বীকৃতি।' }],
    stats: [{ value: '১৪৩৩', label: 'বঙ্গাব্দ' }],
  },
  {
    id: 'independence-day',
    title: 'স্বাধীনতার ঘোষণা: সেই রাতের দলিল',
    intro: 'একাত্তরের ২৬ মার্চ — নথি, সাক্ষ্য আর আর্কাইভে ফিরে দেখা।',
    collection: 'national', subcategory: 'স্বাধীনতা দিবস', cover: images.rally,
    theme: { bg: '#123d2c', accent: '#e0473b' }, start: '2026-03-26',
    timeline: defaultTimeline, stats: [{ value: '২৬ মার্চ', label: 'স্বাধীনতা দিবস' }],
  },
  {
    id: 'women-day',
    title: 'যাঁরা পথ দেখান: নারী দিবসের বিশেষ আয়োজন',
    intro: 'কারখানা থেকে গবেষণাগার — বদলে দেওয়া নারীদের গল্প।',
    collection: 'international', subcategory: 'আন্তর্জাতিক নারী দিবস', cover: images.garment,
    theme: { bg: '#4a1f3d', accent: '#f08bb4' }, start: '2026-03-08',
    timeline: [{ year: '১৯০৮', text: 'নিউইয়র্কে নারী শ্রমিকদের মিছিল।' }, { year: '১৯৭৫', text: 'জাতিসংঘের স্বীকৃতি।' }],
    stats: [{ value: '৫৫%', label: 'পোশাকশিল্পে নারী শ্রমিক' }],
  },
  {
    id: 'environment-day',
    title: 'সবুজের দাবি: বিশ্ব পরিবেশ দিবস',
    intro: 'বন, নদী আর শহরের বাতাস নিয়ে বিশেষ প্রতিবেদন।',
    collection: 'international', subcategory: 'বিশ্ব পরিবেশ দিবস', cover: images.sundarban,
    theme: { bg: '#1f4a2c', accent: '#9ad06b' }, start: '2026-06-05',
    timeline: [{ year: '১৯৭৩', text: 'প্রথম বিশ্ব পরিবেশ দিবস।' }], stats: [{ value: '১০,০০০', label: 'বর্গকিমি সুন্দরবন' }],
  },
  {
    id: 'durga-puja',
    title: 'শারদীয় দুর্গোৎসব: প্রতিমার কারিগরেরা',
    intro: 'মণ্ডপের পেছনের মানুষদের গল্প, সম্প্রীতির উৎসব।',
    collection: 'festival', subcategory: 'দুর্গাপূজা', cover: images.jamdani,
    theme: { bg: '#7a2414', accent: '#f2a541' }, start: '2026-10-17', end: '2026-10-21',
    timeline: [{ year: '১৬শ শতক', text: 'বাংলায় শারদীয় পূজার প্রচলন।' }], stats: [{ value: '৩২,০০০+', label: 'পূজামণ্ডপ' }],
  },
  {
    id: 'eid-homecoming',
    title: 'নাড়ির টানে বাড়ি ফেরা: ঈদ আয়োজন',
    intro: 'ঈদযাত্রা, হাট-বাজার আর পরিবারের মিলনের গল্প।',
    collection: 'festival', subcategory: 'ঈদ আয়োজন', cover: images.riverBoats,
    theme: { bg: '#0f3b3a', accent: '#e6c36a' }, start: '2026-05-27',
    timeline: [], stats: [{ value: '১ কোটি+', label: 'মানুষ ঢাকা ছাড়েন' }],
  },
  {
    id: 'old-dhaka-heritage',
    title: 'পুরান ঢাকা: চার শতাব্দীর উত্তরাধিকার',
    intro: 'স্থাপত্য, খাবার আর মানুষের মুখে মুখে টিকে থাকা ইতিহাস।',
    collection: 'history', subcategory: 'ঐতিহ্য ও সংস্কৃতি', cover: images.oldDhaka,
    theme: { bg: '#5a3a1f', accent: '#e8b86d' }, start: '2026-08-10',
    timeline: [{ year: '১৬০৮', text: 'মোগল রাজধানী ঢাকা।' }, { year: '১৬৭৮', text: 'লালবাগ কেল্লার নির্মাণ শুরু।' }], stats: [{ value: '৪০০+', label: 'বছরের নগর' }],
  },
  {
    id: 'youth-skills',
    title: 'তরুণের হাতে আগামী: দক্ষতার ক্যাম্পেইন',
    intro: 'চাকরির বাজার, প্রযুক্তি আর উদ্যোক্তা হওয়ার পথ।',
    collection: 'campaign', subcategory: 'শিক্ষা ও তরুণ প্রজন্ম', cover: images.itWorkers,
    theme: { bg: '#0b4a63', accent: '#f0b429' }, start: '2026-09-01', end: '2026-09-30',
    timeline: [], stats: [{ value: '২ কোটি', label: 'তরুণ শ্রমশক্তি' }],
  },
  {
    id: 'sidr-memory',
    title: 'সিডরের ক্ষত: ১৯ বছর পর',
    intro: 'যে রাত বদলে দিয়েছিল উপকূলের মানচিত্র, তার স্মরণ।',
    collection: 'history', subcategory: 'বিশেষ স্মরণ', cover: images.lighthouse,
    theme: { bg: '#1c2f3a', accent: '#8fc9e0' }, start: '2026-11-15',
    timeline: [{ year: '১৫ নভেম্বর ২০০৭', text: 'ঘূর্ণিঝড় সিডর আঘাত হানে।' }], stats: [{ value: '৩,৪০০+', label: 'প্রাণহানি' }],
  },
];

export const featuredChapterId = 'victory-55';
