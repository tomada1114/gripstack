import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Points the plugin at the request configuration and wires the message
// catalogs into the build. Stated explicitly rather than left to the plugin's
// default search, so `src/i18n/request.ts` can be found by reading this file.
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // The whole site is files in `out/`, so a lesson opens whether or not the API
  // does. A page that needs the request fails the build.
  output: "export",

  // `/ja/` is then `ja/index.html`, and the address with the slash answers 200
  // instead of redirecting to the one without it.
  trailingSlash: true,

  // `next dev` otherwise writes two blocks of its own into `apps/web/AGENTS.md`,
  // and creates the file when it is missing. The root AGENTS.md is this
  // repository's hand-written source of truth for every agent, and a file a tool
  // rewrites behind the author is not one a reviewer can read a diff of.
  // `agentUpgrade` also prints upgrade reminders to agents; Dependabot and the
  // OSV scan hold that job here.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default withNextIntl(nextConfig);
