import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ShowUp",
    short_name: "ShowUp",
    description:
      "Post a workout photo every day. Miss one and AI writes your scouting report on the Wall of Shame.",
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#0c0c0e",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
