import type { NextConfig } from "next";

const config: NextConfig = {
  // Lets several builds run side by side without sharing a folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  serverExternalPackages: ["better-sqlite3"],
};

export default config;
