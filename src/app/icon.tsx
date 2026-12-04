import { ImageResponse } from "next/og";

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
  const radius = Math.round(dimension * 0.22);
  const svgSize = Math.round(dimension * 0.62);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#4A7C6F",
          borderRadius: `${radius}px`,
        }}
      >
        <svg
          width={svgSize}
          height={svgSize}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M49 15C34 15 21 24 18 41C17.4 44.3 17.8 47.4 18.6 50C21.2 50.8 24.3 51.2 27.6 50.6C44.6 47.6 53 34.6 53 19.6C53 17.9 51.2 15 49 15Z"
            fill="#F7F6F2"
            fillOpacity="0.96"
          />
          <path
            d="M16 49C23 39 33 30 45 23"
            stroke="#4A7C6F"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <circle cx="20" cy="20" r="5" fill="#C2845A" />
        </svg>
      </div>
    ),
    {
      width: dimension,
      height: dimension,
    }
  );
}
