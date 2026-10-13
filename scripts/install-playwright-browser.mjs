// Ensures the Chromium binary Playwright needs for the Justdial scraper
// (src/modules/crm/justdial-import.service.ts) survives a production deploy.
// Hostinger's build doesn't persist devDependency-only installs, and the
// scraper's `browserType.launch` fails outright without this binary present
// at runtime. Best-effort: a host that blocks the download (no network, no
// write access) shouldn't fail the whole deploy over it.
import { spawnSync } from "node:child_process";

const result = spawnSync("npx", ["playwright", "install", "chromium"], {
  stdio: "inherit",
  shell: true,
});

if (result.status !== 0) {
  console.warn(
    "[playwright:install] Chromium install failed or was skipped — the Justdial scraper will not run until this is resolved on the host.",
  );
}
