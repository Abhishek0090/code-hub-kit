import { ImageResponse } from "next/og";
import { SITE_NAME, TAGLINE } from "@/lib/site";

export const alt = `${SITE_NAME}: ${TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card shown when a link to the site is shared on LinkedIn, X, Slack and similar. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg, #0b0b0d 0%, #1e1b4b 100%)",
          color: "#fafafa",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 96,
            height: 96,
            borderRadius: 24,
            background: "linear-gradient(135deg, #2563eb, #7c3aed)",
            fontSize: 44,
            fontWeight: 700,
          }}
        >
          {"{ }"}
        </div>
        <div style={{ marginTop: 40, fontSize: 84, fontWeight: 700, letterSpacing: -2 }}>{SITE_NAME}</div>
        <div style={{ marginTop: 16, fontSize: 40, color: "#c7d2fe" }}>{TAGLINE}</div>
        <div style={{ marginTop: 48, fontSize: 28, color: "#a1a1aa" }}>
          Project to Script · Run Code · Format Convert · PNG / SVG Convert
        </div>
      </div>
    ),
    size,
  );
}
