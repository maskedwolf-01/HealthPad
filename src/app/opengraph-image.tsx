import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #0A1628 0%, #0F2547 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            maxWidth: "650px",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              padding: "8px 14px",
              borderRadius: "999px",
              background: "rgba(0, 110, 255, 0.18)",
              border: "1px solid rgba(110, 173, 255, 0.4)",
              color: "#6EADFF",
              fontSize: "20px",
              fontWeight: 600,
              width: "fit-content",
            }}
          >
            HealthPad · PHCC Workspace
          </div>

          <div
            style={{
              fontSize: "54px",
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-0.02em",
            }}
          >
            Unified Patient Records. Built for Clinics.
          </div>

          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.4,
              color: "#CBD5E1",
            }}
          >
            Lifelong HP-XXXX-NG IDs, QR cards, offline sync, and DHIS2-ready reporting.
          </div>
        </div>

        <div
          style={{
            width: "390px",
            height: "460px",
            borderRadius: "28px",
            overflow: "hidden",
            border: "1px solid rgba(255, 255, 255, 0.14)",
            background: "#050B14",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <img
            src="https://healthpad-omega.vercel.app/images/og-team.png"
            alt="HealthPad clinical team"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "top center",
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
