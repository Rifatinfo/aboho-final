import { images } from './images';

export type PhotoStory = {
  id: string;
  title: string;
  description: string;
  photographer: string;
  location: string;
  date: string;
  count: number;
  image: string;
  tall?: boolean;
  /** Captioned frames from the CMS gallery; without them, frames come from a shared pool. */
  frames?: { id: string; image: string; caption: string }[];
};

export type PhotoCard = {
  id: string;
  kind: 'stat' | 'quote' | 'photo' | 'compare';
  topic: string;
  headline: string;
  stat?: string;
  statLabel?: string;
  compare?: { label: string; value: string }[];
  quoteBy?: string;
  image?: string;
  source: string;
  date: string;
  /** Background shown on the card's detail page. */
  context: string;
};

export type PhotoOpinion = {
  id: string;
  title: string;
  summary: string;
  author: string;
  role: string;
  avatar: string;
  image: string;
  date: string;
  readMinutes: number;
  body: string[];
};

export const photoTabs = [
  { id: 'all', label: 'সব' },
  { id: 'photo', label: 'আলোকচিত্র' },
  { id: 'card', label: 'ফটোকার্ড' },
  { id: 'comment', label: 'মন্তব্য' },
];

export const photoHero: PhotoStory = {
  id: 'ph-fishermen',
  title: 'ভোরের জাল: পদ্মার শেষ জেলেরা',
  description:
    'নদী ছোট হচ্ছে, মাছ কমছে, তবু প্রতি ভোরে জাল নিয়ে নামেন তাঁরা। তিন মৌসুম ধরে পদ্মার জেলেপাড়ায় ক্যামেরা হাতে থেকেছেন আমাদের আলোকচিত্রী।',
  photographer: 'শাহরিয়ার কবির',
  location: 'মাওয়া, মুন্সিগঞ্জ',
  date: '৬ নভেম্বর ২০২৬',
  count: 24,
  image: images.fisherman,
};

export const photoStories: PhotoStory[] = [
  { id: 'ph-sundarban', title: 'কুয়াশায় ঢাকা সুন্দরবনের সকাল', description: 'বনজীবীদের দিন শুরু হয় নৌকায়।', photographer: 'সাদিয়া ইসলাম', location: 'শ্যামনগর, সাতক্ষীরা', date: '৫ নভেম্বর ২০২৬', count: 18, image: images.sundarban, tall: true },
  { id: 'ph-jamdani', title: 'তাঁতির আঙুলে জামদানি', description: 'রূপগঞ্জের তাঁতিপাড়া।', photographer: 'মাহমুদুল হাসান', location: 'রূপগঞ্জ, নারায়ণগঞ্জ', date: '৪ নভেম্বর ২০২৬', count: 12, image: images.jamdani },
  { id: 'ph-flood', title: 'পানিবন্দি গ্রামের দিনলিপি', description: 'উত্তরের বন্যা।', photographer: 'শাহরিয়ার কবির', location: 'চিলমারী, কুড়িগ্রাম', date: '৪ নভেম্বর ২০২৬', count: 21, image: images.flood },
  { id: 'ph-garment', title: 'সেলাইয়ের সারি', description: 'পোশাক কারখানার এক শিফট।', photographer: 'নুসরাত জাহান', location: 'আশুলিয়া, ঢাকা', date: '৩ নভেম্বর ২০২৬', count: 15, image: images.garment, tall: true },
  { id: 'ph-old-dhaka', title: 'পুরান ঢাকার অলিগলি', description: 'চার শতাব্দীর শহর।', photographer: 'জোবায়ের আল মাহমুদ', location: 'লালবাগ, ঢাকা', date: '৩ নভেম্বর ২০২৬', count: 30, image: images.oldDhaka },
  { id: 'ph-paddy', title: 'লবণাক্ত মাটিতে আমনের হাসি', description: 'উপকূলের কৃষি।', photographer: 'সাদিয়া ইসলাম', location: 'দাকোপ, খুলনা', date: '২ নভেম্বর ২০২৬', count: 14, image: images.paddy, tall: true },
  { id: 'ph-lily', title: 'শাপলার বিল', description: 'বর্ষার শেষ দিনগুলো।', photographer: 'মাহমুদুল হাসান', location: 'কোটালীপাড়া, গোপালগঞ্জ', date: '১ নভেম্বর ২০২৬', count: 9, image: images.waterlily },
  { id: 'ph-city', title: 'রাতের নগর', description: 'আলোর রেখায় ঢাকা।', photographer: 'শাহরিয়ার কবির', location: 'মহাখালী, ঢাকা', date: '৩১ অক্টোবর ২০২৬', count: 11, image: images.cityNight },
];

export const photoOfTheDay: PhotoStory = {
  id: 'ph-day',
  title: 'প্রবালের ফাঁকে ফিরে আসা',
  description:
    'পর্যটক নিয়ন্ত্রণের পর সেন্টমার্টিনের প্রবাল প্রাচীরে আবার দেখা মিলছে সামুদ্রিক কচ্ছপের। ভোরের স্বচ্ছ পানিতে তোলা ছবি।',
  photographer: 'তানভীর আহমেদ',
  location: 'সেন্টমার্টিন, কক্সবাজার',
  date: '৭ নভেম্বর ২০২৬',
  count: 1,
  image: images.turtle,
};

export const weeklyBest: PhotoStory[] = [
  { id: 'wk-1', title: 'বাতিঘরের শেষ আলো', description: 'সন্ধ্যা নামার আগে কুতুবদিয়ার বাতিঘরে জ্বলে ওঠে প্রথম আলো — সাগর থেকে ফেরা জেলেদের দিশা।', photographer: 'তানভীর আহমেদ', location: 'কুতুবদিয়া', date: '৫ নভেম্বর', count: 1, image: images.lighthouse },
  { id: 'wk-2', title: 'নদীঘাটে অপেক্ষা', description: 'ভাঙনে ঘর হারিয়ে যমুনার ঘাটে নৌকার অপেক্ষায় চরের মানুষ।', photographer: 'নুসরাত জাহান', location: 'সিরাজগঞ্জ', date: '৪ নভেম্বর', count: 1, image: images.riverBoats },
  { id: 'wk-3', title: 'চরের পাঠশালা', description: 'বন্যার পানি নামতেই আবার বসেছে টিনের চালার স্কুল — বেঞ্চের চেয়ে শিশুর সংখ্যা বেশি।', photographer: 'মাহমুদুল হাসান', location: 'গাইবান্ধা', date: '৩ নভেম্বর', count: 1, image: images.school },
  { id: 'wk-4', title: 'ফ্লাডলাইটের নিচে', description: 'শেষ ওভারের উত্তেজনায় মিরপুরের গ্যালারি — জয়ের মুহূর্তের আগে দম বন্ধ করা অপেক্ষা।', photographer: 'আবহ ক্রীড়া', location: 'মিরপুর', date: '২ নভেম্বর', count: 1, image: images.cricket },
  { id: 'wk-5', title: 'স্মৃতির জানালা', description: 'একাত্তরের স্মৃতি নিয়ে জানালার পাশে বসে থাকেন তিনি — পাঁচ দশকের অপেক্ষা চোখেমুখে।', photographer: 'সাদিয়া ইসলাম', location: 'যশোর', date: '১ নভেম্বর', count: 1, image: images.elder },
];

export const specialPhotoStory: PhotoStory = {
  id: 'ph-special',
  title: 'নদী যেখানে ঘর কেড়ে নেয়',
  description:
    'যমুনার ভাঙনে এক মৌসুমেই বিলীন তিনটি গ্রাম। বাস্তুচ্যুত পরিবারগুলোর সঙ্গে ছয় মাস কাটিয়ে তৈরি এই ফটোস্টোরি — চর থেকে শহরের বস্তি পর্যন্ত এক দীর্ঘ যাত্রার দলিল।',
  photographer: 'নুসরাত জাহান',
  location: 'চৌহালী, সিরাজগঞ্জ',
  date: '২৮ অক্টোবর ২০২৬',
  count: 36,
  image: images.riverBoats,
};

export type ArchivePhoto = { id: string; year: string; title: string; description: string; location: string; image: string };

export const photoArchive: ArchivePhoto[] = [
  { id: 'ar-1', year: '১৯৭০', title: 'নির্বাচনী জনসভা', description: 'সত্তরের নির্বাচনের আগে রেসকোর্স ময়দানে লাখো মানুষের জনসভা — আবহ আর্কাইভে সংরক্ষিত দুর্লভ নেগেটিভ থেকে।', location: 'রেসকোর্স ময়দান, ঢাকা', image: images.rally },
  { id: 'ar-2', year: '১৯৮৮', title: 'মহাপ্লাবন', description: 'দেশের দুই-তৃতীয়াংশ ডুবিয়ে দেওয়া আটাশির বন্যায় পানিবন্দি ঢাকার রাস্তা।', location: 'ঢাকা', image: images.flood },
  { id: 'ar-3', year: '১৯৯৬', title: 'সংসদ ভবনের সন্ধ্যা', description: 'লুই কানের স্থাপত্যে সন্ধ্যার আলো — নতুন সংসদের প্রথম অধিবেশনের দিন।', location: 'শেরেবাংলা নগর, ঢাকা', image: images.parliament },
  { id: 'ar-4', year: '২০০৭', title: 'সিডরের পর উপকূল', description: 'ঘূর্ণিঝড় সিডরের পরদিন বিধ্বস্ত উপকূল; দাঁড়িয়ে আছে শুধু বাতিঘর।', location: 'কুতুবদিয়া, কক্সবাজার', image: images.lighthouse },
  { id: 'ar-5', year: '২০১৩', title: 'কারখানার শ্রমিক', description: 'রানা প্লাজা ধসের পর কাজে ফেরা পোশাকশ্রমিকেরা — কর্মস্থলের নিরাপত্তার প্রশ্ন তখনো অমীমাংসিত।', location: 'সাভার, ঢাকা', image: images.garment },
  { id: 'ar-6', year: '২০২৪', title: 'রাজপথের প্রতিবাদ', description: 'রাজপথে ছাত্র-জনতার মিছিল — দিনের পর দিন রাস্তায় থাকা এক প্রজন্মের ছবি।', location: 'শাহবাগ, ঢাকা', image: images.protest },
];

export const photoCards: PhotoCard[] = [
  { id: 'pc-1', kind: 'stat', topic: 'জলবায়ু', headline: 'উপকূলের লবণাক্ত জমি দুই দশকে বেড়েছে', stat: '২৬%', statLabel: '২০০০ থেকে ২০২৫ সালে', source: 'মৃত্তিকা সম্পদ উন্নয়ন ইনস্টিটিউট', date: '৬ নভেম্বর ২০২৬', context: 'মৃত্তিকা সম্পদ উন্নয়ন ইনস্টিটিউটের জরিপ অনুযায়ী উপকূলের ১৯ জেলায় লবণাক্ত জমির পরিমাণ দুই দশকে উল্লেখযোগ্য হারে বেড়েছে। ঘূর্ণিঝড়ের জলোচ্ছ্বাস, চিংড়িঘেরে লোনাপানি তোলা আর উজানের পানিপ্রবাহ কমে যাওয়া — তিনটিই এর পেছনে বড় কারণ।' },
  { id: 'pc-2', kind: 'photo', topic: 'স্বাস্থ্য', headline: 'জেলা হাসপাতালে প্রতি ৩ জন চিকিৎসকের পদে ১টি শূন্য', image: images.hospital, source: 'স্বাস্থ্য অধিদপ্তর', date: '৫ নভেম্বর ২০২৬', context: 'স্বাস্থ্য অধিদপ্তরের হিসাবে জেলা ও সদর হাসপাতালগুলোতে অনুমোদিত চিকিৎসক পদের এক-তৃতীয়াংশ ফাঁকা। বিশেষজ্ঞ পদে শূন্যতা আরও বেশি, ফলে জটিল রোগের চিকিৎসায় রোগীদের ঢাকামুখী হতে হচ্ছে।' },
  { id: 'pc-3', kind: 'quote', topic: 'শিক্ষা', headline: 'শিক্ষক প্রশিক্ষণ ছাড়া কোনো শিক্ষাক্রমই শ্রেণিকক্ষে সফল হয় না।', quoteBy: 'অধ্যাপক রেহানা পারভীন, শিক্ষাবিদ', source: 'আবহ সাক্ষাৎকার', date: '৫ নভেম্বর ২০২৬', context: 'নতুন শিক্ষাক্রম বাস্তবায়নের তৃতীয় বছরে আবহকে দেওয়া সাক্ষাৎকারে শিক্ষাবিদ রেহানা পারভীন বলেন, পাঠ্যবই বদলালেও শ্রেণিকক্ষের চর্চা বদলাতে শিক্ষকের প্রস্তুতিই মূল চাবিকাঠি।' },
  { id: 'pc-4', kind: 'compare', topic: 'অর্থনীতি', headline: 'এক বছরে নিত্যপণ্যের দাম', compare: [{ label: 'চাল (কেজি)', value: '+১৮%' }, { label: 'ডাল (কেজি)', value: '+২৪%' }, { label: 'সয়াবিন তেল (লিটার)', value: '+১১%' }], source: 'টিসিবি বাজারদর', date: '৪ নভেম্বর ২০২৬', context: 'টিসিবির বাজারদর অনুযায়ী গত এক বছরে মোটা চাল, মসুর ডাল ও বোতলজাত সয়াবিন তেলের দাম বেড়েছে উল্লেখযোগ্য হারে। নিম্ন আয়ের পরিবারের খাদ্যব্যয়ে এর চাপ সবচেয়ে বেশি।' },
  { id: 'pc-5', kind: 'photo', topic: 'পরিবেশ', headline: 'সুন্দরবনে বাঘের সংখ্যা এখন ১২৫', image: images.sundarban, source: 'বন বিভাগ, বাঘ জরিপ ২০২৪', date: '৩ নভেম্বর ২০২৬', context: 'বন বিভাগের ক্যামেরা ট্র্যাপ জরিপ ২০২৪ অনুযায়ী সুন্দরবনের বাংলাদেশ অংশে বাঘের সংখ্যা ১২৫, যা ২০১৮ সালের জরিপের চেয়ে ১১টি বেশি।' },
  { id: 'pc-6', kind: 'stat', topic: 'প্রযুক্তি', headline: 'আইটি খাতের রপ্তানি আয়', stat: '১.৯ বিলিয়ন', statLabel: 'মার্কিন ডলার, ২০২৫-২৬ অর্থবছর', source: 'বেসিস', date: '২ নভেম্বর ২০২৬', context: 'বেসিসের হিসাবে সফটওয়্যার ও আইটি সেবা রপ্তানি থেকে ২০২৫-২৬ অর্থবছরে আয় হয়েছে প্রায় ১.৯ বিলিয়ন মার্কিন ডলার। ফ্রিল্যান্সারদের ব্যক্তিগত আয় এ হিসাবের বাইরে।' },
];

export const photoOpinions: PhotoOpinion[] = [
  { id: 'po-1', title: 'ছবি কি সত্য বলে, নাকি সত্য তৈরি করে?', summary: 'ফটোসাংবাদিকতায় ফ্রেম বাছাই নিজেই একটি সম্পাদকীয় সিদ্ধান্ত। দর্শকের প্রতি দায় তাই দ্বিগুণ।', author: 'ড. ফারুক আহমেদ', role: 'আলোকচিত্র সমালোচক', avatar: images.authorMale, image: images.protest, date: '৬ নভেম্বর ২০২৬', readMinutes: 7, body: ['ক্যামেরা মিথ্যা বলে না — এই বিশ্বাসের ওপর দাঁড়িয়ে আছে ফটোসাংবাদিকতা। কিন্তু প্রতিটি ছবিই একটি বাছাই: কোন মুহূর্ত, কোন কোণ, ফ্রেমের ভেতরে কে থাকবে আর কে বাদ পড়বে। এই সিদ্ধান্তগুলো আলোকচিত্রী নেন শাটার টেপার আগেই।', 'একই মিছিলের দুটি ছবি দুই রকম গল্প বলতে পারে। একটিতে উত্তেজিত জনতা, অন্যটিতে শান্তভাবে দাঁড়িয়ে থাকা মানুষ। দুটিই সত্য, কিন্তু কোনটি ছাপা হবে, সেটি সম্পাদকীয় সিদ্ধান্ত — আর দর্শক সেই সিদ্ধান্তের কথা জানেন না।', 'তাই ফটোসাংবাদিকের দায় দ্বিগুণ: যা দেখেছেন তা দেখানো, এবং যা দেখাচ্ছেন তা যেন পুরো ঘটনার প্রতিনিধিত্ব করে। ক্যাপশনে প্রেক্ষাপট দেওয়া, প্রয়োজনে একাধিক ছবি দিয়ে গল্প বলা — এগুলো সততার ন্যূনতম শর্ত।'] },
  { id: 'po-2', title: 'দুর্যোগের ছবিতে মানুষের মর্যাদা', summary: 'বিপন্ন মানুষের ছবি তোলার আগে তাঁর সম্মতি ও সম্মান কতটা ভাবি আমরা?', author: 'নাসরিন সুলতানা', role: 'ফটোসাংবাদিক', avatar: images.authorFemale, image: images.flood, date: '৪ নভেম্বর ২০২৬', readMinutes: 6, body: ['বন্যার পানিতে কোমর ডুবিয়ে দাঁড়িয়ে থাকা মা, কোলে শিশু — এমন ছবি পাঠকের মন ছুঁয়ে যায়, সাহায্যও আসে। কিন্তু যিনি ছবিতে আছেন, তাঁর কাছে কি আমরা অনুমতি চেয়েছিলাম?', 'দুর্যোগের মুহূর্তে মানুষ সবচেয়ে অসহায়। সেই অসহায়ত্বকে দৃশ্যমান করা জরুরি, কিন্তু তা যেন তাঁর সম্মান কেড়ে না নেয়। শিশুর মুখ, ত্রাণের লাইনে ধাক্কাধাক্কি, কান্নার ক্লোজআপ — এসব ছবি প্রকাশের আগে প্রশ্ন করা দরকার: এটি কি গল্পের জন্য অপরিহার্য?', 'আমাদের নিউজরুমে আমরা কয়েকটি নিয়ম মেনে চলি: সম্ভব হলে সম্মতি নেওয়া, শিশুর পরিচয় আড়াল করা, আর বিপন্ন মানুষকে শুধু ভুক্তভোগী হিসেবে নয়, লড়াকু মানুষ হিসেবে দেখানো।'] },
  { id: 'po-3', title: 'মোবাইল ক্যামেরা ও নাগরিক সাংবাদিকতা', summary: 'সবার হাতে ক্যামেরা, কিন্তু যাচাইয়ের দায় কার?', author: 'ড. ফারুক আহমেদ', role: 'আলোকচিত্র সমালোচক', avatar: images.authorMale, image: images.cityNight, date: '২ নভেম্বর ২০২৬', readMinutes: 5, body: ['যেকোনো ঘটনার প্রথম ছবি এখন আসে কোনো পথচারীর মোবাইল থেকে। এতে খবর দ্রুত পৌঁছায়, কিন্তু সঙ্গে আসে ভুল তথ্যের ঝুঁকি — পুরোনো ছবি নতুন বলে চালানো, প্রসঙ্গ বাদ দিয়ে কাটা দৃশ্য।', 'নাগরিকের তোলা ছবি সাংবাদিকতার জন্য আশীর্বাদ, যদি তা যাচাই করা হয়। কে তুলেছেন, কখন, কোথায় — মেটাডেটা, রিভার্স ইমেজ সার্চ আর প্রত্যক্ষদর্শীর সঙ্গে কথা বলে এই প্রশ্নগুলোর উত্তর খোঁজা এখন নিউজরুমের রোজকার কাজ।', 'দায়টা শুধু গণমাধ্যমের নয়। শেয়ার করার আগে এক মুহূর্ত থেমে ভাবা — ছবিটি কোথা থেকে এল — এটুকু অভ্যাসই ভুয়া তথ্যের বিস্তার অনেকখানি ঠেকাতে পারে।'] },
];
