/**
 * Where the media library lives for the signed-in workspace. Staff use the CMS
 * library; writers get their own uploads at /writer/media. Each shell sets it
 * while rendering, before any picker or upload can run.
 */
let base = "/cms/media";

export function setMediaBase(next: "/cms/media" | "/writer/media") {
  base = next;
}

/** e.g. mediaPath() → "/cms/media", mediaPath("/folders") → "/cms/media/folders". */
export const mediaPath = (suffix = "") => `${base}${suffix}`;
