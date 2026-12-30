"use client";

import Image from "next/image";
import Link from "next/link";
import { useSiteData } from "@/components/providers/site-data";

/** `onNavigate`: e.g. closes the mobile menu, so the click always visibly does something (even on the home page). */
type LogoProps = { className?: string; onNavigate?: () => void };

export function Logo({ className = "h-12", onNavigate }: LogoProps) {
  const { site } = useSiteData();
  return (
    <Link
      href="/"
      onClick={onNavigate}
      aria-label={`${site.name} — প্রচ্ছদ`}
      className="inline-flex shrink-0 items-center"
    >
      {site.logoUrl ? (
        // A logo uploaded in the CMS (Settings › Site identity).
        // In the dark theme and over the home hero it is shown as a white silhouette so it reads on the deep background.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={site.logoUrl} alt={site.name} className={`w-auto object-contain dark:brightness-0 dark:invert overlay:brightness-0 overlay:invert ${className}`} />
      ) : (
        <>
          {/* Brand logo in the light theme, the white logo in the dark theme (CSS picks one). */}
          <Image
            src="/assets/logo.png"
            alt="আবহ"
            width={530}
            height={209}
            className={`w-auto object-contain dark:hidden overlay:hidden ${className}`}
          />
          <Image
            src="/assets/dark-logo.png"
            alt="আবহ"
            width={544}
            height={209}
            className={`hidden w-auto object-contain dark:block overlay:block ${className}`}
          />
        </>
      )}
    </Link>
  );
}
