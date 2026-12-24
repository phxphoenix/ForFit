import { ImageResponse } from "next/og";
import { BRAND_HEX } from "@/components/ui/theme-constants";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: BRAND_HEX.lightPrimary,
        }}
      >
        <svg
          width="124"
          height="124"
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="2"
            y="2"
            width="36"
            height="36"
            rx="3"
            stroke={BRAND_HEX.iconBrassStroke}
            strokeWidth="1.6"
          />
          <path
            d="M10 34V20a10 10 0 0 1 20 0v14"
            stroke={BRAND_HEX.iconGlyph}
            strokeWidth="2.2"
          />
          <line
            x1="8"
            y1="29"
            x2="32"
            y2="12"
            stroke={BRAND_HEX.iconSunBeam}
            strokeWidth="2.2"
          />
          <circle cx="20" cy="18" r="3" fill={BRAND_HEX.iconSunBeam} />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
