import type { MetadataRoute } from "next";
import { BRAND_HEX } from "@/components/ui/theme-constants";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ForFit — Spokojny rytm ruchu",
    short_name: "ForFit",
    description:
      "Spokojna, wspierająca aplikacja treningowa dla iPhone i przeglądarek mobilnych.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BRAND_HEX.lightCanvas,
    theme_color: BRAND_HEX.lightPrimary,
    lang: "pl",
    icons: [
      {
        src: "/icon/192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
