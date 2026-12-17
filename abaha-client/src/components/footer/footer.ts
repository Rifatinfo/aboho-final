import { NavLink } from "@/constants/navigation";


export const footerColumns: { title: string; links: NavLink[] }[] = [
  {
    title: 'আবহ',
    links: [
      { label: 'প্রচ্ছদ', href: '/' },
      { label: 'তথ্য', href: '/news' },
      { label: 'সম্পাদকীয় নীতি', href: '#' },
      { label: 'যোগাযোগ', href: '#' },
    ],
  },
  {
    title: 'সহযোগিতা',
    links: [
      { label: 'আমাদের টিম', href: '#' },
      { label: 'লেখা পাঠান', href: '#' },
      { label: 'বিজ্ঞাপন দিন', href: '#' },
      { label: 'ক্যারিয়ার', href: '#' },
    ],
  },
];

export const legalLinks: NavLink[] = [
  { label: 'গোপনীয়তা নীতি', href: '#' },
  { label: 'ব্যবহারের শর্তাবলি', href: '#' },
];

export const contactInfo = {
  email: 'info@aboho.net',
  address: '৭/১০, ব্লক-এ, বসিলা সিটি ডেভলপার্স, মোহাম্মদপুর, ঢাকা- ১২০৭',
};
