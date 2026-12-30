import { NavLink } from "@/constants/navigation";


export const footerColumns: { title: string; links: NavLink[] }[] = [
  {
    title: 'আবহ',
    links: [
      { label: 'প্রচ্ছদ', href: '/' },
      { label: 'তথ্য', href: '/about' },
      { label: 'সম্পাদকীয় নীতি', href: '/editorial-policy' },
      { label: 'যোগাযোগ', href: '/contact' },
    ],
  },
  {
    title: 'সহযোগিতা',
    links: [
      { label: 'আমাদের টিম', href: '/team' },
      { label: 'লেখা পাঠান', href: '/submit' },
      { label: 'বিজ্ঞাপন দিন', href: '/advertise' },
      { label: 'ক্যারিয়ার', href: '/careers' },
    ],
  },
];

export const legalLinks: NavLink[] = [
  { label: 'গোপনীয়তা নীতি', href: '/privacy' },
  { label: 'ব্যবহারের শর্তাবলি', href: '/terms' },
];

export const contactInfo = {
  email: 'info@aboho.net',
  address: '৭/১০, ব্লক-এ, বসিলা সিটি ডেভলপার্স, মোহাম্মদপুর, ঢাকা- ১২০৭',
};
