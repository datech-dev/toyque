import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ruha Aura",
    short_name: "Ruha Aura",
    description: "Playful luxury children's toys, hair accessories & jewellery",
    start_url: "/",
    display: "standalone",
    background_color: "#FDFBF7",
    theme_color: "#1F2421",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}

