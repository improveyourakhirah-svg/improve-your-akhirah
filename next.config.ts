import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Hadith search reads its index and the chapter files (for snippets) at request time.
  outputFileTracingIncludes: {
    "/api/search/hadith": ["./src/data/hadith-search/**", "./src/data/hadith/**"],
    // Most hadith chapters render on their first visit (not at build time), so they read the files at runtime.
    "/\\[lang\\]/hadith/**": ["./src/data/hadith/**"],
    // Likewise most surahs.
    "/\\[lang\\]/quran/**": ["./src/data/quran/**"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
