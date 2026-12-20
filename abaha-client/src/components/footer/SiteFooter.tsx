"use client";
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowUpRightIcon, MailIcon, MapPinIcon, SendIcon } from 'lucide-react';
import { Logo } from '../layout/header/Logo';
import { useSiteData } from '@/components/providers/site-data';
import { SocialLinks } from '../layout/header/SocialLinks';

/**
 * Site paths go through next/link: the page changes client-side and the footer (part of the
 * root layout) stays mounted, instead of a full reload that re-renders the whole chrome.
 * Placeholders ("#") and external URLs stay plain anchors.
 */
function FooterLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  if (href.startsWith('/') && !href.startsWith('//')) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}

/*
 * Below the desktop breakpoint the footer stacks, and everything is centered
 * (text-center / justify-center). From lg up it returns to the left-aligned
 * three-column layout.
 */
export function SiteFooter() {
  const { footerColumns, legalLinks, contact: contactInfo, site } = useSiteData();
  return (
    <footer className="w-full bg-canvas text-center text-ink lg:text-left">
      <div className="mx-auto max-w-[1105px] px-5 py-7 lg:py-12">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr] lg:gap-10">
          {/* Newsletter — primary */}
          <div>
            <div className="flex justify-center lg:justify-start">
              <Logo className="h-12" />
            </div>
            
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
            {site.tagline}
          </p>
          <a
            href={site.telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-5 flex max-w-sm items-center gap-3 border border-line bg-white p-3 transition-colors duration-150 hover:border-brand"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#229ED9] text-white">
              <SendIcon className="-ml-0.5 h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold leading-tight text-ink">{site.telegramLabel}</span>
              <span className="mt-0.5 block text-xs text-ink-muted">{site.telegramUrl.replace(/^https?:\/\//, "")}</span>
            </span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-brand text-white transition-colors duration-150 group-hover:bg-brand-dark">
              <ArrowUpRightIcon className="h-4 w-4" />
            </span>
          </a>
          </div>

          {/* Link columns */}
          <div className="mx-auto grid w-full max-w-sm grid-cols-2 gap-x-10 gap-y-8 lg:col-span-2 lg:mx-0 lg:max-w-none">
            {footerColumns.map((col, index) => (
              // Below lg the two columns meet at the centre: first right-aligned, second left-aligned.
              <nav key={col.title} aria-label={col.title} className={index === 0 ? 'text-right lg:text-left' : 'text-left'}>
                <h3 className="text-sm font-semibold text-brand">{col.title}</h3>
                <ul className="mt-4 space-y-3">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <FooterLink
                        href={l.href}
                        className="text-[15px] text-ink transition-colors duration-150 hover:text-brand hover:underline hover:decoration-brand/40 hover:underline-offset-4"
                      >
                        {l.label}
                      </FooterLink>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          {/* Social + contact */}
          <div>
            <h3 className="text-sm font-semibold text-brand">আমাদের অনুসরণ করুন</h3>
            <div className="mt-4 flex justify-center lg:justify-start">
              <SocialLinks />
            </div>
            <ul className="mt-6 space-y-3 text-[15px] text-ink-muted">
              <li className="flex items-start justify-center gap-2.5 lg:justify-start">
                <MailIcon className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <a href={`mailto:${contactInfo.email}`} className="hover:text-brand">
                  {contactInfo.email}
                </a>
              </li>
              {/* Mobile: icon flows inline with the centered text so it sits beside the first line. */}
              <li className="lg:flex lg:items-start lg:gap-2.5">
                <MapPinIcon className="mr-1.5 inline-block h-4 w-4 shrink-0 align-[-2px] text-brand lg:mr-0 lg:mt-1" aria-hidden="true" />
                <span>{contactInfo.address}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="bg-brand">
        <div className="mx-auto flex max-w-[1105px] flex-col items-center gap-1 px-5 py-4 text-xs text-white/85 lg:flex-row lg:justify-between">
          <p>{site.copyright}</p>
          <ul className="flex gap-2">
            {legalLinks.map((l) => (
              <li key={l.label}>
                <FooterLink href={l.href} className="transition-colors duration-150 hover:text-white">
                  {l.label}
                </FooterLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
