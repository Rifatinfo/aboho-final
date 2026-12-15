export type VideoCategory =
  | 'ভিডিও ফিচার'
  | 'ফিলার'
  | 'কথন'
  | 'এক্সপ্লেইনার'
  | 'মাইক্রো ডকু'
  | 'ভিডিও স্টোরি'
  | 'সাক্ষাৎকার';

export type Video = {
  id: string;
  category: VideoCategory;
  title: string;
  description: string;
  /** "mm:ss", or "লাইভ" for a live stream */
  duration: string;
  views: number;
  /** relative, e.g. "২ ঘণ্টা আগে" */
  time: string;
  date: string;
  image: string;
  badge?: 'ফিচার্ড' | 'লাইভ';
  trending?: boolean;
  youtubeId?: string;
};

/**
 * Anything the shared video cards and the detail player can show. Video opinions
 * (সম্পাদকীয় › ভিডিও মতামত) use it with their own category and detail link.
 */
export type PlayableVideo = Omit<Video, 'category'> & { category: string; href?: string };

export type VideoTab = { id: string; label: string; category?: VideoCategory; blurb?: string };
