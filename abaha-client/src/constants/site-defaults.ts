import { contactInfo, footerColumns, legalLinks } from "@/components/footer/footer";
import { categories, primaryNav, socials, topics, type NavGroup, type NavLink, type SocialId } from "@/constants/navigation";

export interface SiteData {
  primaryNav: NavLink[];
  /** The ফরম্যাট groups with their sub-categories (header menu). */
  categories: NavGroup[];
  /** The বিষয়সমূহ list. */
  topics: NavLink[];
  latest: { title: string; category: string; time: string; image: string; href?: string }[];
  socials: (NavLink & { id: SocialId })[];
  footerColumns: { title: string; links: NavLink[] }[];
  legalLinks: NavLink[];
  contact: { email: string; address: string; phone?: string };
  site: { name: string; tagline: string; copyright: string; telegramUrl: string; telegramLabel: string; logoUrl: string | null };
}

/**
 * The site chrome (menus, footer, site name) used when the CMS can't be reached
 * or a menu doesn't exist. No stories: the সর্বশেষ list is empty without the CMS.
 */
export const STATIC_SITE_DATA: SiteData = {
  primaryNav,
  categories,
  topics,
  latest: [],
  socials,
  footerColumns,
  legalLinks,
  contact: contactInfo,
  site: {
    name: "আবহ",
    tagline: "বহুমাত্রিক দৃষ্টিকোণ",
    copyright: "© ২০২৬ আবহ , সর্বস্বত্ব সংরক্ষিত",
    telegramUrl: "https://t.me/abahunews",
    telegramLabel: "টেলিগ্রামে যুক্ত হোন",
    logoUrl: null,
  },
};
