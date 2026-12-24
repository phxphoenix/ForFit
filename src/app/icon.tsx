import { ImageResponse } from "next/og";
import { BRAND_HEX } from "@/components/ui/theme-constants";

export function generateImageMetadata() {
  return [
    {
      contentType: "image/png",
      size: { width: 192, height: 192 },
      id: "192",
    },
    {
      contentType: "image/png",
      size: { width: 512, height: 512 },
      id: "512",
    },
  ];
}

export default async function Icon({
  id,
}: {
  id: Promise<string>;
}) {
  const resolvedId = await id;
  const dimension = resolvedId === "192" ? 192 : 512;
  const radius = Math.round(dimension * 0.18);
  const svgSize = Math.round(dimension * 0.68);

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
          borderRadius: `${radius}px`,
        }}
      >
        <svg
          width={svgSize}
          height={svgSize}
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
      width: dimension,
      height: dimension,
    }
  );
}
