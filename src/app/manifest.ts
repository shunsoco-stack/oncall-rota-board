import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "夜間休日オンコール当番ボード",
    short_name: "オンコール当番",
    description: "夜間と休日の当番、交代、カバレッジを確認できます。",
    lang: "ja",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0b111d",
    theme_color: "#0b111d",
    icons: [
      { src: "/pwa-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
