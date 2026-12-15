export const img = {
  forest: 'https://cdn.magicpatterns.com/patterns/generated-images/f4e7ecc7-068d-43fc-a696-cea1d70dc944.jpg',
  hero: 'https://cdn.magicpatterns.com/patterns/generated-images/a6b1a0ea-8b3a-49c5-9776-f082b18de38b.jpg',
  protest: 'https://cdn.magicpatterns.com/patterns/generated-images/4dbe8ff9-51ae-453c-a0c7-2d72c89b56ed.jpg',
  speaker: 'https://cdn.magicpatterns.com/patterns/generated-images/6597918a-b139-409f-91bb-dd12edeb28bd.jpg',
  dna: 'https://cdn.magicpatterns.com/patterns/generated-images/29d501f3-c22f-402c-8308-0fee38722c33.jpg',
  stocks: 'https://cdn.magicpatterns.com/patterns/generated-images/1b142466-7eff-4e6a-a913-34c786ee8522.jpg',
  skyscraper: 'https://cdn.magicpatterns.com/patterns/generated-images/56797986-ca63-4394-8e61-1bd875c0e27c.jpg',
  books: 'https://cdn.magicpatterns.com/patterns/generated-images/f1074492-35d2-4266-ac91-742ae41f48d6.jpg',
  sundarban: 'https://cdn.magicpatterns.com/patterns/generated-images/5f0a0614-ad37-410f-bdff-f4f584fadc7b.jpg',
  riverBoats: 'https://cdn.magicpatterns.com/patterns/generated-images/0ecf67ed-96a1-468f-9830-45ef58b4b87d.jpg',
  drone: 'https://cdn.magicpatterns.com/patterns/generated-images/ffa4905c-22d9-4229-9104-36b0ae0053ec.jpg',
  rally: 'https://cdn.magicpatterns.com/patterns/generated-images/65ebe0d5-e8e7-4e64-863e-62d3839e014e.jpg',
  oldDhaka: 'https://cdn.magicpatterns.com/patterns/generated-images/d8405e53-705c-408c-87cf-c2f7d9fb1a0f.jpg',
  turtle: 'https://cdn.magicpatterns.com/patterns/generated-images/d0669f05-3495-4796-9c12-dcbdce4dc951.jpg',
  lighthouse: 'https://cdn.magicpatterns.com/patterns/generated-images/c580a560-85e3-4d03-b4d2-b6c36be0fe66.jpg',
  waterlily: 'https://cdn.magicpatterns.com/patterns/generated-images/3587cfc3-f7c3-4636-9540-0bd394c2fdfd.jpg',
  river: 'https://cdn.magicpatterns.com/patterns/generated-images/58a7a45d-6567-48d2-af69-14b769038b2f.jpg',
  interview: 'https://cdn.magicpatterns.com/patterns/generated-images/a638e07c-655e-470e-86db-6090b771245b.jpg',
};

export const navLinks = [
  { label: 'খবর', to: '/news' },
  { label: 'ভিডিও', to: '/video' },
  { label: 'ছবি', to: '/photo' },
  { label: 'সম্পাদকীয়', to: '/opinion' },
  { label: 'ফ্যাক্ট বিশ্লেষণ', to: '/fact-check' },
  { label: 'বিশেষ চ্যাপ্টার', to: '/special' },
];

export const heroStory = {
  category: 'ইতিহাসের পাতা',
  title: '১৯৩৬ সালে প্যালেস্টাইন ধর্মঘট: প্যালেস্টাইন বিদ্রোহের ইতিহাস',
  deck: 'ছয় মাসের সাধারণ ধর্মঘট কীভাবে একটি জাতির প্রতিরোধের ভাষা বদলে দিয়েছিল — ফিরে দেখা।',
  image: img.protest,
};

export const heroRelated = [
  { category: 'ঐতিহ্য', title: 'পুরান ঢাকার দালানগুলো কেন হারিয়ে যাচ্ছে', image: img.oldDhaka },
  { category: 'ইতিহাস', title: 'সত্তরের নির্বাচন ও একটি জনসভার অজানা গল্প', image: img.rally },
  { category: 'শিল্প-সাহিত্য', title: 'পুরোনো পাণ্ডুলিপিতে বাংলা গদ্যের জন্মকথা', image: img.books },
];

export const newsLead = {
  category: 'বিশ্লেষণ',
  title: '"হামাস এখন কিভাবে নেতৃত্ব দিচ্ছে" — যুদ্ধের পর নতুন সমীকরণ',
  time: '৩০ মিনিট আগে',
  image: img.speaker,
};

export const newsSpecial = [
  { category: 'অর্থনীতি', title: 'ডলার সংকটে আমদানি: কোথায় দাঁড়িয়ে অর্থনীতি', time: '১ ঘণ্টা আগে', image: img.stocks },
  { category: 'নগর', title: 'আকাশছোঁয়া শহরে বাসযোগ্যতার প্রশ্ন', time: '২ ঘণ্টা আগে', image: img.skyscraper },
  { category: 'জলবায়ু পরিবর্তন', title: 'নদীর পাড়ে বদলে যাওয়া জীবিকার গল্প', time: '৩ ঘণ্টা আগে', image: img.riverBoats },
  { category: 'শিল্প-সাহিত্য', title: 'পুরোনো পাণ্ডুলিপিতে বাংলা গদ্যের জন্মকথা', time: '৪ ঘণ্টা আগে', image: img.books },
];

export const newsGrid = [
  { category: 'বিজ্ঞান', title: 'নতুন ভাইরাস গবেষণায় যে প্রশ্নগুলো এখনো অমীমাংসিত', time: '৩ ঘণ্টা আগে', image: img.dna },
  { category: 'অর্থনীতি-বাণিজ্য', title: 'শেয়ারবাজারে আস্থা ফেরাতে কী করা দরকার', time: '৪ ঘণ্টা আগে', image: img.stocks },
  { category: 'বিশ্লেষণ', title: 'দুবাইয়ের মতো শহর গড়ার স্বপ্ন কতটা বাস্তব', time: '৫ ঘণ্টা আগে', image: img.skyscraper },
  { category: 'শিল্প-সাহিত্য', title: 'যে বইগুলো বদলে দিয়েছে বিশ শতকের রাজনীতি', time: '৮ ঘণ্টা আগে', image: img.books },
];

export const videoLead = {
  id: 'sundarban-crisis',
  time: '১০ ঘণ্টা আগে',
  duration: '২৪:৩০',
  category: 'ডকুমেন্টারি',
  title: 'জল-জঙ্গলের মিতালী ও দুর্গম সুন্দরবন: নীরবতার আড়ালে বিপন্নতার সংকেত',
  image: img.sundarban,
};

export const videoBottomSmall = [
  { category: 'অর্থনীতি', title: 'বাজেটের অঙ্ক সহজ ভাষায়', time: '১ দিন আগে', duration: '৫:৩০', image: img.stocks },
  { category: 'শিল্প-সাহিত্য', title: 'হারানো গ্রন্থাগারের খোঁজে', time: '২ দিন আগে', duration: '৯:১২', image: img.books },
];

export const videoSide = [
  { category: 'কথন', title: 'মাঝের আড়ালে: এক সাক্ষাৎকারের গল্প', time: '৪ ঘণ্টা আগে', duration: '৪:১০', image: img.interview },
  { category: 'প্রতিবেদন', title: 'নদী ভাঙনে বাস্তুহারা মানুষের কথা', time: '৬ ঘণ্টা আগে', duration: '৩:৪১', image: img.riverBoats },
  { category: 'বিশ্লেষণ', title: 'সংবাদ সম্মেলনে যা বলা হয়নি', time: '৮ ঘণ্টা আগে', duration: '৫:২০', image: img.speaker },
  { category: 'প্রকৃতি', title: 'শাপলার বিলে এক দিন', time: '১ দিন আগে', duration: '২:০২', image: img.waterlily },
  ...videoBottomSmall,
].map((story, index) => ({ ...story, id: `video-side-${index + 1}` }));

export const videoBottomLarge = [
  { category: 'আন্তর্জাতিক', title: 'ড্রোন যুদ্ধ: আধুনিক রণকৌশলের নতুন অধ্যায়', time: '৫ ঘণ্টা আগে', duration: '৮:০২', image: img.drone },
  { category: 'ইতিহাস', title: 'একাত্তরের জনসভা: আর্কাইভ থেকে ফিরে দেখা', time: '১ দিন আগে', duration: '১২:৪৫', image: img.rally },
];

export const photos = [
  { category: 'প্রকৃতি', title: 'সমুদ্রের গভীরে সবুজ কচ্ছপের নিঃশব্দ যাত্রা', image: img.turtle },
  { category: 'ভ্রমণ', title: 'নিঃসঙ্গ বাতিঘর: উপকূলের প্রহরী', image: img.lighthouse },
  { category: 'প্রকৃতি', title: 'বর্ষার বিলে শাপলার হাসি', image: img.waterlily },
  { category: 'জীবনধারা', title: 'নদীর পাড়ে মোহনার জীবন', image: img.riverBoats },
  { category: 'ঐতিহ্য', title: 'পুরান ঢাকার অলিগলিতে এক বিকেল', image: img.oldDhaka },
  { category: 'প্রকৃতি', title: 'কুয়াশাভেজা জলাভূমির ভোর', image: img.sundarban },
];

export const editorialLead = {
  category: 'কথন · ৪৮:২০',
  title: '২০২৬: বিশ্ব রাজনীতির সম্ভাব্য পর্যালোচনা (পর্ব-১)',
  description:
    'যুদ্ধ, নির্বাচন আর অর্থনৈতিক টানাপোড়েনে কোন পথে এগোচ্ছে বিশ্ব? আন্তর্জাতিক সম্পর্ক বিশেষজ্ঞদের সঙ্গে খোলামেলা আলাপ।',
  image: img.interview,
};

export const editorialList = [
  { category: 'কথন', title: '২০২৬: বিশ্ব রাজনীতির সম্ভাব্য পর্যালোচনা (পর্ব-২)', time: '১ দিন আগে', duration: '৪২:০০', image: img.speaker },
  { category: 'কথন', title: 'মহামারির পরের পৃথিবী: বিজ্ঞান কী বলে', time: '২ দিন আগে', duration: '৩৬:৩২', image: img.dna },
  { category: 'কথন', title: 'নগরায়ণ ও আমাদের ভবিষ্যৎ শহর', time: '৩ দিন আগে', duration: '৩১:০২', image: img.skyscraper },
  { category: 'কথন', title: 'অর্থনীতির সংকট: সাধারণ মানুষের হিসাব', time: '৪ দিন আগে', duration: '৩৮:১০', image: img.stocks },
];

export const factChecks = [
  { category: 'প্রামাণ্যচিত্র', title: 'সাতই মার্চ: একটি ভাষণের জন্ম', time: '১৮ মিনিট', duration: '১৮:৩০', image: img.rally },
  { category: 'প্রামাণ্যচিত্র', title: 'পুরান ঢাকা: চার শতাব্দীর শহর', time: '৪৫ মিনিট', duration: '৪৫:০০', image: img.oldDhaka },
  { category: 'প্রামাণ্যচিত্র', title: 'সুন্দরবনের নীরব সংকট', time: '৩২ মিনিট', duration: '৩২:১০', image: img.sundarban },
  { category: 'প্রামাণ্যচিত্র', title: 'নদীমাতৃক দেশের হারানো নৌপথ', time: '২৭ মিনিট', duration: '২৭:৪০', image: img.riverBoats },
  { category: 'প্রামাণ্যচিত্র', title: 'আকাশে নতুন যুদ্ধ: ড্রোনের রাজনীতি', time: '২২ মিনিট', duration: '২২:১৫', image: img.drone },
];

export const footerColumns = [
  { title: 'আবহ', links: ['প্রচ্ছদ', 'খবর', 'সম্পাদকীয় নীতি', 'যোগাযোগ'] },
  { title: 'সহযোগিতা', links: ['আমাদের টিম', 'লেখা পাঠান', 'বিজ্ঞাপন দিন', 'ক্যারিয়ার'] },
];


export type Story = {
  id: string;
  title: string;
  category: string;
  image: string;
  time: string;
  excerpt?: string;
  duration?: string;
  youtubeId?: string;
  author?: string;
  /** Where the card links; the static teasers have none. */
  href?: string;
};

export const documentaries: Story[] = [
  { id: 'd1', title: 'নদীর মেয়েরা: জীবন ও জীবিকার লড়াই', category: 'প্রামাণ্যচিত্র', image: img.river, time: '২৫ মিনিট', duration: '২৫:০০' },
  { id: 'd2', title: '১৯৩৬: প্যালেস্টাইন বিদ্রোহের ইতিহাস', category: 'প্রামাণ্যচিত্র', image: img.hero, time: '৩২ মিনিট', duration: '৩২:১৫' },
  { id: 'd3', title: 'সাতই মার্চ: একটি ভাষণের জন্ম', category: 'প্রামাণ্যচিত্র', image: img.rally, time: '২৮ মিনিট', duration: '২৮:৪০' },
  { id: 'd4', title: 'পুরান ঢাকা: চার শতাব্দীর শহর', category: 'প্রামাণ্যচিত্র', image: img.oldDhaka, time: '৪০ মিনিট', duration: '৪০:১০' },
  { id: 'd5', title: 'সুন্দরবনের নীরব সংকট', category: 'প্রামাণ্যচিত্র', image: img.forest, time: '৩৫ মিনিট', duration: '৩৫:২০' },
];

// Shared story adapters keep the home sections and their typed cards in sync.
export const heroSideStories = heroRelated.map((story, index) => ({ ...story, id: `hero-${index + 1}` }));
export const featureLead = newsLead;
export const featureSpecial: Story[] = newsSpecial.map((story, index) => ({ ...story, id: `special-${index + 1}` }));
export const featureGrid: Story[] = newsGrid.map((story, index) => ({ ...story, id: `feature-${index + 1}` }));
export const videoBelow: Story[] = videoBottomLarge.map((story, index) => ({ ...story, id: `video-below-${index + 1}` }));
export const photoStories = photos.map((story, index) => ({ ...story, id: `photo-${index + 1}` }));
export const podcastLead = { ...editorialLead, id: 'podcast-lead', duration: '৪৮:২০', excerpt: editorialLead.description };
export const podcastEpisodes: Story[] = editorialList.map((story, index) => ({ ...story, id: `podcast-${index + 1}` }));
