import { ChartBlock } from "./ChartBlock";
import { ScrollBlock } from "./ScrollBlock";
import { StatsBlock } from "./StatsBlock";
import { TabsBlock } from "./TabsBlock";
import type { ChartData, ScrollData, StatsData, TabsData } from "./types";

/** An animated block from the CMS editor. The API has already checked its shape. */
export function DataBlock({ kind, data }: { kind: unknown; data: unknown }) {
  if (!data || typeof data !== "object") return null;
  switch (kind) {
    case "chart":
      return <ChartBlock data={data as ChartData} />;
    case "stats":
      return <StatsBlock data={data as StatsData} />;
    case "tabs":
      return <TabsBlock data={data as TabsData} />;
    case "scroll":
      return <ScrollBlock data={data as ScrollData} />;
    default:
      return null;
  }
}
