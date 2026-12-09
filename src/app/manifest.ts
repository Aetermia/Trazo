import type { MetadataRoute } from "next";

/** PWA manifest with design token colors and route install targets. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trazo — recorridos a pie",
    short_name: "Trazo",
    description: "Recorridos urbanos curados para conocer la ciudad a pie, parada por parada.",
    start_url: "/",
    display: "standalone",
    background_color: "#F4EFE6",
    theme_color: "#F4EFE6",
    lang: "es-AR",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
