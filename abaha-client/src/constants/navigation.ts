import { img } from '@/components/home/home';
export type NavLink = { label: string; href: string };

/** A top-level category and its sub-categories (the menu opens these as an accordion). */
export type NavGroup = { id: string; label: string; href: string; children: NavLink[] };

/** The links in the header's top bar. */
export const primaryNav: NavLink[] = [
  { label: 'তথ্য', href: '/news' },
  { label: 'ভিডিও', href: '/video' },
  { label: 'ছবি', href: '/photo' },
  { label: 'সম্পাদকীয়', href: '/opinion' },
  { label: 'ফ্যাক্ট বিশ্লেষণ', href: '/fact-check' },
  { label: 'বিশেষ চ্যাপ্টার', href: '/special' },
];

/** The "ফরম্যাট" list in the menu: categories with their sub-categories. */
export const categories: NavGroup[] = [
  {
    id: 'news',
    label: 'তথ্য',
    href: '/news',
    children: [
      { label: 'প্রতিবেদন', href: '/news?tab=report' },
      { label: 'ফিচার', href: '/news?tab=feature' },
      { label: 'ভিডিও তথ্য', href: '/news?tab=video' },
      { label: 'প্রবন্ধ', href: '/news?tab=essay' },
    ],
  },
  {
    id: 'video',
    label: 'ভিডিও',
    href: '/video',
    children: [
      { label: 'ভিডিও ফিচার', href: '/video?cat=feature' },
      { label: 'ফিলার', href: '/video?cat=filler' },
      { label: 'কথন', href: '/video?cat=kothon' },
      { label: 'এক্সপ্লেইনার', href: '/video?cat=explainer' },
      { label: 'মাইক্রো ডকু', href: '/video?cat=microdoc' },
      { label: 'ভিডিও স্টোরি', href: '/video?cat=story' },
      { label: 'সাক্ষাৎকার', href: '/video?cat=interview' },
    ],
  },
  {
    id: 'photo',
    label: 'ছবি',
    href: '/photo',
    children: [
      { label: 'আলোকচিত্র', href: '/photo?tab=photo' },
      { label: 'ফটোকার্ড', href: '/photo?tab=card' },
      { label: 'মন্তুব্য', href: '/photo?tab=comment' },
    ],
  },
  {
    id: 'editorial',
    label: 'সম্পাদকীয়',
    href: '/opinion',
    children: [
      { label: 'মতামত', href: '/opinion?tab=opinion' },
      { label: 'ভিডিও মতামত', href: '/opinion?tab=video' },
    ],
  },
  
  {
    id: 'fact',
    label: 'ফ্যাক্ট বিশ্লেষণ',
    href: '/fact-check',
    children: [
      { label: 'ফ্যাক্ট চেক', href: '/fact-check?tab=factcheck' },
      { label: 'মিডিয়া ওয়াচ', href: '/fact-check?tab=media' },
      { label: 'বিশ্লেষণ', href: '/fact-check?tab=analysis' },
      { label: 'কেইস স্টাডিস', href: '/fact-check?tab=cases' },
    ],
  },
  { id: 'special', label: 'বিশেষ চ্যাপ্টার', href: '/special', children: [] },
];

export const topics: NavLink[] = [
  { label: 'বাংলাদেশ', href: '#' },
  { label: 'ইতিহাস', href: '#' },
  { label: 'বৈশ্বিক', href: '#' },
  { label: 'রাজনীতি', href: '#' },
  { label: 'সংস্কৃতি', href: '#' },
  { label: 'শিল্প ও সাহিত্য', href: '#' },
  { label: 'প্রযুক্তি ও বিজ্ঞান', href: '#' },
  { label: 'প্রকৃতি', href: '#' },
  { label: 'অর্থনীতি ও বাণিজ্য', href: '#' },
  { label: 'জীবন ও জীবিকা', href: '#' },
  { label: 'ধর্ম ও দর্শন', href: '#' },
  { label: 'শিক্ষা', href: '#' },
  { label: 'ফিল্ম ও মিডিয়া', href: '#' },
  { label: 'লাইফস্টাইল', href: '#' },
  { label: 'উদযাপন', href: '#' },
  { label: 'খেলাধুলা', href: '#' },
  { label: 'স্বাস্থ্য', href: '#' },
  { label: 'কৃষি', href: '#' },
  { label: 'ক্যারিয়ার', href: '#' },
  { label: 'ভোজন', href: '#' },
  { label: 'নারী', href: '#' },
  { label: 'শিশু', href: '#' },
  
].map((topic) => ({ ...topic, href: `/news?topic=${encodeURIComponent(topic.label)}` }));
export const latest: { title: string; category: string; time: string; image: string }[] = [
  { title: 'বঙ্গোপসাগরের নীল অর্থনীতি: সম্ভাবনা কতটা বাস্তব?', category: 'বিশ্লেষণ', time: '২০ মিনিট আগে', image: img.lighthouse },
  { title: 'ঢাকার পুরোনো বাড়িগুলো যে গল্প বলে', category: 'ইতিহাস', time: '১ ঘণ্টা আগে', image: img.oldDhaka },
  { title: 'ভাইরাল ছবিটি আসলে কোথাকার?', category: 'ফ্যাক্টচেক', time: '২ ঘণ্টা আগে', image: img.drone },
];

export type SocialId = 'facebook' | 'youtube' | 'x' | 'instagram' | 'tiktok' | 'linkedin';

export const socials: (NavLink & { id: SocialId })[] = [
  { id: 'facebook', label: 'ফেসবুক', href: '#' },
  { id: 'youtube', label: 'ইউটিউব', href: '#' },
  { id: 'x', label: 'এক্স', href: '#' },
  { id: 'instagram', label: 'ইনস্টাগ্রাম', href: '#' },
  { id: 'tiktok', label: 'টিকটক', href: '#' },
  { id: 'linkedin', label: 'লিংকডইন', href: '#' },
];
