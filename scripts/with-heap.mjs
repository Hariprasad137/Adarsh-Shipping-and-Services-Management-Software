#!/usr/bin/env node
// Sets NODE_OPTIONS so the 8GB heap limit propagates to Next.js's forked
// typecheck/build workers — a CLI flag on the parent `node` process only
// applies to that process, not children it spawns.
import { spawnSync } from "node:child_process";

const flag = "--max-old-space-size=8192";
process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, flag]
  .filter(Boolean)
  .join(" ");

const [, , ...cmd] = process.argv;
const result = spawnSync(cmd[0], cmd.slice(1), {
  stdio: "inherit",
  shell: true,
  env: process.env,
});
process.exit(result.status ?? 1);
