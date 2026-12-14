import { ImageResponse } from "next/og";

/**
 * The app icon for the web app manifest, drawn at build time so there are no image files to keep. A maskable icon fills
 * the whole square (the phone cuts its own shape) and keeps the mark inside the central safe zone.
 */
export function pwaIcon(px: number, maskable: boolean) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #2563eb, #7c3aed)",
          borderRadius: maskable ? 0 : Math.round(px * 0.22),
          color: "#ffffff",
          fontSize: Math.round(px * (maskable ? 0.3 : 0.4)),
          fontWeight: 700,
        }}
      >
        {"{ }"}
      </div>
    ),
    { width: px, height: px },
  );
}
