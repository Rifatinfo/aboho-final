import type { Video, VideoTab } from '../types/video';
import { images } from './images';

const img = images;

export const videoTabs: VideoTab[] = [
  { id: 'all', label: 'সব ভিডিও' },
  { id: 'feature', label: 'ভিডিও ফিচার', category: 'ভিডিও ফিচার', blurb: 'গভীর অনুসন্ধান আর মাঠের গল্প, সিনেমার ভাষায়।' },
  { id: 'filler', label: 'ফিলার', category: 'ফিলার', blurb: 'এক-দুই মিনিটে দিনের জরুরি খবর।' },
  { id: 'kothon', label: 'কথন', category: 'কথন', blurb: 'বিশেষজ্ঞদের সঙ্গে খোলামেলা আলাপ।' },
  { id: 'explainer', label: 'এক্সপ্লেইনার', category: 'এক্সপ্লেইনার', blurb: 'জটিল বিষয়, সহজ ব্যাখ্যা।' },
  { id: 'microdoc', label: 'মাইক্রো ডকু', category: 'মাইক্রো ডকু', blurb: 'ছোট পর্দায় বড় গল্প — স্বল্পদৈর্ঘ্য প্রামাণ্যচিত্র।' },
  { id: 'story', label: 'ভিডিও স্টোরি', category: 'ভিডিও স্টোরি', blurb: 'মানুষের জীবন, মানুষের কণ্ঠে।' },
  { id: 'interview', label: 'সাক্ষাৎকার', category: 'সাক্ষাৎকার', blurb: 'আলোচিত মানুষদের মুখোমুখি।' },
];

export const videos: Video[] = [
  { id: 'v-sundarban', category: 'ভিডিও ফিচার', badge: 'ফিচার্ড', trending: true, title: 'জল-জঙ্গলের মিতালী: নীরবতার আড়ালে সুন্দরবনের বিপন্নতা', description: 'লবণাক্ততা, দূষণ আর বনজীবীদের জীবনসংগ্রাম — তিন মাস ধরে সুন্দরবনের গভীরে ক্যামেরা নিয়ে ঘুরেছে আবহ।', duration: '২৪:৩০', views: 1243000, time: '২ ঘণ্টা আগে', date: '৫ নভেম্বর ২০২৬', image: img.sundarban },
  { id: 'v-election-live', category: 'ফিলার', badge: 'লাইভ', trending: true, title: 'নির্বাচন কমিশনের সংবাদ সম্মেলন — সরাসরি', description: 'তফসিল ঘোষণা নিয়ে নির্বাচন কমিশনের বিশেষ সংবাদ সম্মেলন।', duration: 'লাইভ', views: 86400, time: 'এখন চলছে', date: '৫ নভেম্বর ২০২৬', image: img.parliament },
  { id: 'v-world-politics', category: 'কথন', trending: true, title: '২০২৬: বিশ্ব রাজনীতির সম্ভাব্য পর্যালোচনা (পর্ব-১)', description: 'যুদ্ধ, নির্বাচন আর অর্থনৈতিক টানাপোড়েনে কোন পথে বিশ্ব।', duration: '৪৮:২০', views: 562000, time: '৩ ঘণ্টা আগে', date: '৫ নভেম্বর ২০২৬', image: img.interview },
  { id: 'v-dollar', category: 'এক্সপ্লেইনার', trending: true, title: 'ডলারের দাম বাড়লে আপনার বাজারে কী হয়?', description: 'আমদানি, মূল্যস্ফীতি আর রিজার্ভের সম্পর্ক — সহজ গ্রাফিক্সে।', duration: '৬:১২', views: 932000, time: '৪ ঘণ্টা আগে', date: '৫ নভেম্বর ২০২৬', image: img.stocks },
  { id: 'v-fisherman', category: 'মাইক্রো ডকু', trending: true, title: 'ভোরের জাল: পদ্মার শেষ জেলেরা', description: 'নদী ছোট হচ্ছে, মাছ কমছে — তবু জাল ফেলেন যাঁরা।', duration: '১২:৪৫', views: 418000, time: '৫ ঘণ্টা আগে', date: '৫ নভেম্বর ২০২৬', image: img.fisherman },
  { id: 'v-garment', category: 'ভিডিও স্টোরি', trending: true, title: 'সেলাই মেশিনের শব্দে এক মায়ের স্বপ্ন', description: 'পোশাক কারখানার শ্রমিক রহিমার দিনলিপি।', duration: '৮:৩০', views: 671000, time: '৬ ঘণ্টা আগে', date: '৫ নভেম্বর ২০২৬', image: img.garment },
  { id: 'v-elder', category: 'সাক্ষাৎকার', trending: true, title: '“একাত্তরের সেই রাত আমি ভুলিনি” — এক বীরাঙ্গনার মুখোমুখি', description: 'পাঁচ দশক পর প্রথমবার ক্যামেরার সামনে নিজের গল্প বললেন তিনি।', duration: '২২:১০', views: 1108000, time: '৮ ঘণ্টা আগে', date: '৫ নভেম্বর ২০২৬', image: img.elder },
  { id: 'v-cricket', category: 'ফিলার', trending: true, title: 'শেষ ওভারের নাটকীয়তায় সিরিজ জয়', description: 'ম্যাচের রোমাঞ্চকর মুহূর্তগুলো দুই মিনিটে।', duration: '২:১৫', views: 1520000, time: '৯ ঘণ্টা আগে', date: '৫ নভেম্বর ২০২৬', image: img.cricket },

  { id: 'v-oldDhaka', category: 'ভিডিও ফিচার', title: 'পুরান ঢাকা: চার শতাব্দীর শহর', description: 'অলিগলিতে লুকিয়ে থাকা ইতিহাস আর হারিয়ে যেতে বসা স্থাপত্য।', duration: '১৮:৪০', views: 384000, time: '১০ ঘণ্টা আগে', date: '৪ নভেম্বর ২০২৬', image: img.oldDhaka },
  { id: 'v-salinity', category: 'ভিডিও ফিচার', title: 'লবণে ডুবছে উপকূলের ধানখেত', description: 'জলবায়ু পরিবর্তনে বদলে যাওয়া কৃষির চিত্র।', duration: '১৪:২০', views: 216000, time: '১ দিন আগে', date: '৪ নভেম্বর ২০২৬', image: img.paddy },
  { id: 'v-jamdani', category: 'ভিডিও ফিচার', title: 'জামদানির তাঁতে বোনা ঐতিহ্য', description: 'রূপগঞ্জের তাঁতিপাড়ায় এক সপ্তাহ।', duration: '১১:০৫', views: 158000, time: '২ দিন আগে', date: '৩ নভেম্বর ২০২৬', image: img.jamdani },
  { id: 'v-drone', category: 'ভিডিও ফিচার', title: 'আকাশে নতুন যুদ্ধ: ড্রোনের রাজনীতি', description: 'সস্তা ড্রোন কীভাবে বদলে দিচ্ছে যুদ্ধের হিসাব।', duration: '১৬:৫০', views: 297000, time: '৩ দিন আগে', date: '২ নভেম্বর ২০২৬', image: img.drone },

  { id: 'v-flood-filler', category: 'ফিলার', title: 'উত্তরাঞ্চলে বন্যা পরিস্থিতির অবনতি', description: 'কুড়িগ্রাম ও গাইবান্ধায় পানিবন্দি লক্ষাধিক মানুষ।', duration: '১:৪৫', views: 342000, time: '১১ ঘণ্টা আগে', date: '৪ নভেম্বর ২০২৬', image: img.flood },
  { id: 'v-hospital-filler', category: 'ফিলার', title: 'জেলা হাসপাতালে চিকিৎসক সংকট', description: 'সেবা পেতে দিনভর অপেক্ষা রোগীদের।', duration: '১:৩০', views: 128000, time: '১ দিন আগে', date: '৪ নভেম্বর ২০২৬', image: img.hospital },
  { id: 'v-city-filler', category: 'ফিলার', title: 'রাজধানীতে নতুন ট্রাফিক ব্যবস্থা চালু', description: 'প্রথম দিনেই মিশ্র প্রতিক্রিয়া।', duration: '১:৫৫', views: 94000, time: '১ দিন আগে', date: '৪ নভেম্বর ২০২৬', image: img.cityNight },

  { id: 'v-pandemic-kothon', category: 'কথন', title: 'মহামারির পরের পৃথিবী: বিজ্ঞান কী বলে', description: 'ভাইরোলজিস্ট ও জনস্বাস্থ্যবিদদের সঙ্গে আলোচনা।', duration: '৩৬:৩২', views: 211000, time: '১ দিন আগে', date: '৪ নভেম্বর ২০২৬', image: img.dna },
  { id: 'v-city-kothon', category: 'কথন', title: 'নগরায়ণ ও আমাদের ভবিষ্যৎ শহর', description: 'বাসযোগ্য শহর গড়তে কী দরকার।', duration: '৩১:০২', views: 143000, time: '২ দিন আগে', date: '৩ নভেম্বর ২০২৬', image: img.skyscraper },
  { id: 'v-economy-kothon', category: 'কথন', title: 'অর্থনীতির সংকট: সাধারণ মানুষের হিসাব', description: 'মূল্যস্ফীতির চাপে মধ্যবিত্ত।', duration: '৩৮:১০', views: 187000, time: '৩ দিন আগে', date: '২ নভেম্বর ২০২৬', image: img.itWorkers },
  { id: 'v-books-kothon', category: 'কথন', title: 'বই পড়া কি হারিয়ে যাচ্ছে?', description: 'লেখক ও প্রকাশকদের আড্ডা।', duration: '২৯:৪৫', views: 76000, time: '৪ দিন আগে', date: '১ নভেম্বর ২০২৬', image: img.books },

  { id: 'v-ilish-exp', category: 'এক্সপ্লেইনার', trending: true, title: 'ইলিশের স্বাদ কেন পদ্মারটাই সেরা?', description: 'নদী, স্রোত আর খাবারের বিজ্ঞান।', duration: '৫:৪০', views: 488000, time: '১ দিন আগে', date: '৪ নভেম্বর ২০২৬', image: img.ilish },
  { id: 'v-curriculum-exp', category: 'এক্সপ্লেইনার', title: 'নতুন শিক্ষাক্রম: কী বদলাল, কেন বদলাল', description: 'মূল্যায়ন পদ্ধতির পরিবর্তন সহজ ভাষায়।', duration: '৭:২০', views: 265000, time: '২ দিন আগে', date: '৩ নভেম্বর ২০২৬', image: img.school },
  { id: 'v-blue-exp', category: 'এক্সপ্লেইনার', title: 'নীল অর্থনীতি আসলে কী?', description: 'বঙ্গোপসাগরের সম্ভাবনার হিসাব।', duration: '৬:৫৫', views: 172000, time: '৩ দিন আগে', date: '২ নভেম্বর ২০২৬', image: img.lighthouse },
  { id: 'v-strike-exp', category: 'এক্সপ্লেইনার', title: '১৯৩৬-এর প্যালেস্টাইন ধর্মঘট: ৫ মিনিটে ইতিহাস', description: 'যে ধর্মঘট বদলে দিয়েছিল প্রতিরোধের ভাষা।', duration: '৫:১০', views: 356000, time: '৪ দিন আগে', date: '১ নভেম্বর ২০২৬', image: img.protest },

  { id: 'v-turtle-doc', category: 'মাইক্রো ডকু', title: 'সেন্টমার্টিনে ফিরছে কচ্ছপ', description: 'এক দ্বীপের সংরক্ষণ-যুদ্ধ।', duration: '৯:৩০', views: 244000, time: '১ দিন আগে', date: '৪ নভেম্বর ২০২৬', image: img.turtle },
  { id: 'v-lily-doc', category: 'মাইক্রো ডকু', title: 'শাপলার বিলে এক দিন', description: 'জলাভূমির জীবন ও জীবিকা।', duration: '৭:০২', views: 119000, time: '২ দিন আগে', date: '৩ নভেম্বর ২০২৬', image: img.waterlily },
  { id: 'v-rally-doc', category: 'মাইক্রো ডকু', title: 'সাতই মার্চ: একটি ভাষণের জন্ম', description: 'আর্কাইভ থেকে ফিরে দেখা।', duration: '১৮:৩০', views: 802000, time: '৩ দিন আগে', date: '২ নভেম্বর ২০২৬', image: img.rally },
  { id: 'v-lighthouse-doc', category: 'মাইক্রো ডকু', title: 'বাতিঘরের প্রহরী', description: 'কুতুবদিয়ার নিঃসঙ্গ এক জীবন।', duration: '১০:১৫', views: 98000, time: '৫ দিন আগে', date: '৩১ অক্টোবর ২০২৬', image: img.lighthouse },

  { id: 'v-boats-story', category: 'ভিডিও স্টোরি', title: 'নদীভাঙনে ঘর হারানো এক পরিবারের গল্প', description: 'যমুনার পাড় থেকে ঢাকার বস্তি।', duration: '৬:৪০', views: 312000, time: '১ দিন আগে', date: '৪ নভেম্বর ২০২৬', image: img.riverBoats },
  { id: 'v-school-story', category: 'ভিডিও স্টোরি', title: 'চরের স্কুলে একমাত্র শিক্ষক', description: 'নৌকায় চড়ে প্রতিদিন স্কুলে যান মমতাজ আপা।', duration: '৫:৫৫', views: 455000, time: '২ দিন আগে', date: '৩ নভেম্বর ২০২৬', image: img.school },
  { id: 'v-it-story', category: 'ভিডিও স্টোরি', title: 'গ্রাম থেকে ফ্রিল্যান্সিংয়ে বিশ্বজয়', description: 'রংপুরের এক তরুণীর গল্প।', duration: '৭:১০', views: 268000, time: '৩ দিন আগে', date: '২ নভেম্বর ২০২৬', image: img.itWorkers },
  { id: 'v-farmer-story', category: 'ভিডিও স্টোরি', title: 'ধানের দাম, কৃষকের ঘাম', description: 'এক মৌসুমের হিসাব-নিকাশ।', duration: '৬:২০', views: 134000, time: '৪ দিন আগে', date: '১ নভেম্বর ২০২৬', image: img.paddy },

  { id: 'v-economist-int', category: 'সাক্ষাৎকার', title: 'অর্থনীতিবিদের চোখে আগামী বাজেট', description: 'রাজস্ব, ভর্তুকি আর প্রবৃদ্ধি নিয়ে খোলামেলা।', duration: '২৮:৩০', views: 193000, time: '১ দিন আগে', date: '৪ নভেম্বর ২০২৬', image: img.speaker },
  { id: 'v-studio-int', category: 'সাক্ষাৎকার', title: 'সাবেক নির্বাচন কমিশনারের মুখোমুখি', description: 'সুষ্ঠু নির্বাচনের পূর্বশর্ত কী।', duration: '৩৪:১৫', views: 276000, time: '২ দিন আগে', date: '৩ নভেম্বর ২০২৬', image: img.interview },
  { id: 'v-writer-int', category: 'সাক্ষাৎকার', title: 'কথাসাহিত্যিকের লেখার টেবিলে', description: 'নতুন উপন্যাস আর লেখালেখির অভ্যাস।', duration: '২৫:৪০', views: 88000, time: '৩ দিন আগে', date: '২ নভেম্বর ২০২৬', image: img.books },
  { id: 'v-doctor-int', category: 'সাক্ষাৎকার', title: 'স্বাস্থ্যব্যবস্থার সংকট নিয়ে এক চিকিৎসক', description: 'গ্রামের হাসপাতাল থেকে নীতিনির্ধারণ।', duration: '২১:২০', views: 112000, time: '৪ দিন আগে', date: '১ নভেম্বর ২০২৬', image: img.hospital },
];
