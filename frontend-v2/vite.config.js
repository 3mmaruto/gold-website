import { defineConfig, loadEnv } from "vite";
import { reactRouter } from "@react-router/dev/vite";
import { validateBuildConfig } from "./scripts/validate-build-config.mjs";
import projects from "./app/data/projects.json" with { type: "json" };
import { validateProjectsRelease } from "./app/lib/project-contract.js";

export default defineConfig(({ command, mode }) => {
  if (command === "build") {
    const env = loadEnv(mode, process.cwd(), ["VITE_GOLD_", "GOLD_WEBSITE_"]);
    validateBuildConfig(env);
    validateProjectsRelease(projects, env.GOLD_WEBSITE_RELEASE === "true");
  }
  return {
    plugins: [reactRouter()],
    server: { host: "127.0.0.1", headers: { "X-Robots-Tag": "noindex, nofollow" } },
    preview: { host: "127.0.0.1", headers: { "X-Robots-Tag": "noindex, nofollow" } },
  };
});
