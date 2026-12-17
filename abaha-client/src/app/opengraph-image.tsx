import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The preview image shown when any page of the site is shared (Facebook, X, WhatsApp, LinkedIn…).
// Pages that set their own openGraph.images (articles, videos, photos) keep their own picture.
export const alt = "আবহ — তথ্য, বিশ্লেষণ ও ফিচার";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), "public/assets/logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          borderBottom: "24px solid #0b4a63",
        }}
      >
        {/* logo.png is 530×209; shown at 2× */}
        <img src={logoSrc} width={636} height={251} alt="" />
      </div>
    ),
    size,
  );
}
