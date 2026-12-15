import { httpsUrl } from "./doc";

/**
 * Embed providers, for previews in the editor. The API runs the same checks
 * (content-doc.ts → embedInfo) and builds the player source itself, so a
 * stored URL never becomes an arbitrary iframe.
 */
export type EmbedProvider = "youtube" | "vimeo" | "facebook" | "x" | "instagram" | "tiktok" | "video" | "link";

export interface EmbedInfo {
  provider: EmbedProvider;
  src: string | null;
  ratio: number | null;
}

export const PROVIDER_LABEL: Record<EmbedProvider, string> = {
  youtube: "YouTube",
  vimeo: "Vimeo",
  facebook: "Facebook",
  x: "X (Twitter)",
  instagram: "Instagram",
  tiktok: "TikTok",
  video: "Video file",
  link: "Link card",
};

export function embedInfo(raw: string): EmbedInfo | null {
  const href = httpsUrl(raw);
  if (!href) return null;
  const url = new URL(href);
  const host = url.hostname.replace(/^(www|m|mobile)\./, "");
  const path = url.pathname;

  if (host === "youtube.com" || host === "youtu.be" || host === "youtube-nocookie.com") {
    const id = host === "youtu.be" ? path.slice(1).split("/")[0] : (url.searchParams.get("v") ?? /^\/(?:embed|shorts|live)\/([^/?#]+)/.exec(path)?.[1]);
    if (id && /^[\w-]{11}$/.test(id)) return { provider: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}?rel=0`, ratio: 16 / 9 };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = /\/(?:video\/)?(\d{6,12})(?:$|\/)/.exec(path)?.[1];
    if (id) return { provider: "vimeo", src: `https://player.vimeo.com/video/${id}`, ratio: 16 / 9 };
  }
  if (host === "facebook.com" || host === "fb.watch") {
    const isVideo = host === "fb.watch" || /\/(videos|watch|reel)\b/.test(path) || url.searchParams.has("v");
    return {
      provider: "facebook",
      src: `https://www.facebook.com/plugins/${isVideo ? "video" : "post"}.php?href=${encodeURIComponent(href)}&show_text=${isVideo ? "false" : "true"}&width=560`,
      ratio: isVideo ? 16 / 9 : null,
    };
  }
  if (host === "x.com" || host === "twitter.com") {
    const id = /\/status(?:es)?\/(\d{5,25})/.exec(path)?.[1];
    if (id) return { provider: "x", src: `https://platform.twitter.com/embed/Tweet.html?id=${id}`, ratio: null };
  }
  if (host === "instagram.com") {
    const match = /^\/(p|reel|tv)\/([\w-]{5,40})/.exec(path);
    if (match) return { provider: "instagram", src: `https://www.instagram.com/${match[1]}/${match[2]}/embed`, ratio: null };
  }
  if (host === "tiktok.com") {
    const id = /\/video\/(\d{8,25})/.exec(path)?.[1];
    if (id) return { provider: "tiktok", src: `https://www.tiktok.com/embed/v2/${id}`, ratio: 9 / 16 };
  }
  if (/\.(mp4|webm)$/i.test(path)) return { provider: "video", src: href, ratio: 16 / 9 };
  return { provider: "link", src: null, ratio: null };
}
