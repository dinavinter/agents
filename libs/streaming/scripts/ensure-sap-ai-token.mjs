import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const tokenRoot = join(scriptDir, "../../sap-ai-token");
const distJs = join(tokenRoot, "dist/index.js");
const distTypes = join(tokenRoot, "dist/index.d.ts");

if (existsSync(distJs) && existsSync(distTypes)) {
  process.exit(0);
}

const result = spawnSync("pnpm", ["--filter", "sap-ai-token", "run", "build"], {
  cwd: join(scriptDir, "../../.."),
  stdio: "inherit",
});

if (result.error) {
  console.error(result.error);
  process.exit(1);
}
if (result.status !== 0) {
  process.exit(result.status ?? 1);
}
if (!existsSync(distJs) || !existsSync(distTypes)) {
  console.error("sap-ai-token build did not emit dist/index.js and dist/index.d.ts");
  process.exit(1);
}
