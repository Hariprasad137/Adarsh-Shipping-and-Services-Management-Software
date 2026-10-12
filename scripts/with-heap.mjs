#!/usr/bin/env node
// Sets NODE_OPTIONS so the 8GB heap limit propagates to Next.js's forked
// typecheck/build workers — a CLI flag on the parent `node` process only
// applies to that process, not children it spawns.
//
// Also accepts leading KEY=VALUE args (before the real command) to set
// extra env vars cross-platform, since `VAR=val cmd` shell syntax doesn't
// work on Windows. Used to pass SKIP_TYPE_CHECK=true on memory-constrained
// build hosts without a shell-specific workaround.
import { spawnSync } from "node:child_process";

const flag = "--max-old-space-size=8192";
process.env.NODE_OPTIONS = [process.env.NODE_OPTIONS, flag]
  .filter(Boolean)
  .join(" ");

const args = process.argv.slice(2);
while (args.length && /^[A-Z_][A-Z0-9_]*=/.test(args[0])) {
  const [key, ...rest] = args.shift().split("=");
  process.env[key] = rest.join("=");
}

const cmd = args;
const result = spawnSync(cmd[0], cmd.slice(1), {
  stdio: "inherit",
  shell: true,
  env: process.env,
});
process.exit(result.status ?? 1);
