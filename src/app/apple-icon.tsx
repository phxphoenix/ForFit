import { ImageResponse } from "next/og";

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
          backgroundColor: "#4A7C6F",
        }}
      >
        <svg
          width="112"
          height="112"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M49 15C34 15 21 24 18 41C17.4 44.3 17.8 47.4 18.6 50C21.2 50.8 24.3 51.2 27.6 50.6C44.6 47.6 53 34.6 53 19.6C53 17.9 51.2 15 49 15Z"
            fill="#F7F6F2"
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
      ...size,
    }
  );
}
