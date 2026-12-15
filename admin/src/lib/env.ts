// NEXT_PUBLIC_* values are inlined at build time, so they must be referenced
// literally (process.env.NEXT_PUBLIC_X), not through a dynamic key.
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}. Copy .env.example to .env.local.`);
  return value.replace(/\/+$/, "");
}

export const env = {
  apiUrl: required("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL),
  imageUrl: required("NEXT_PUBLIC_IMAGE_URL", process.env.NEXT_PUBLIC_IMAGE_URL),
  /** The public website, for "View on site" links and content previews. */
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
} as const;
