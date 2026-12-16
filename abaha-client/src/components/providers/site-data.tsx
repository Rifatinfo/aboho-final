"use client";

import { createContext, useContext, type ReactNode } from "react";
import { STATIC_SITE_DATA, type SiteData } from "@/constants/site-defaults";

export type { SiteData };

const SiteDataContext = createContext<SiteData>(STATIC_SITE_DATA);

export function SiteDataProvider({ value, children }: { value: SiteData; children: ReactNode }) {
  return <SiteDataContext value={value}>{children}</SiteDataContext>;
}

export function useSiteData() {
  return useContext(SiteDataContext);
}
