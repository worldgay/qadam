import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Qadam — шаг за шагом",
    short_name: "Qadam",
    description: "Бытовые дела по шагам для детей с РАС",
    start_url: "/",
    display: "standalone",
    background_color: "#F3F8F7",
    theme_color: "#0F4C5C",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
