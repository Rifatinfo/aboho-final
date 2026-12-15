"use client";

import Image from "next/image";
import Link from "next/link";
import { useSiteData } from "@/components/providers/site-data";

type LogoProps = { className?: string };

export function Logo({ className = "h-12" }: LogoProps) {
  const { site } = useSiteData();
  return (
    <Link
      href="/"
      aria-label={`${site.name} — প্রচ্ছদ`}
      className="inline-flex shrink-0 items-center"
    >
      {site.logoUrl ? (
        // A logo uploaded in the CMS (Settings › Site identity).
        // In the dark theme it is shown as a white silhouette so it reads on the deep background.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={site.logoUrl} alt={site.name} className={`w-auto object-contain dark:brightness-0 dark:invert ${className}`} />
      ) : (
        <>
          {/* Brand logo in the light theme, the white logo in the dark theme (CSS picks one). */}
          <Image
            src="/assets/logo.png"
            alt="আবহ"
            width={530}
            height={209}
            className={`w-auto object-contain dark:hidden ${className}`}
          />
          <Image
            src="/assets/logo-white.png"
            alt="আবহ"
            width={530}
            height={209}
            className={`hidden w-auto object-contain dark:block ${className}`}
          />
        </>
      )}
    </Link>
  );
}
