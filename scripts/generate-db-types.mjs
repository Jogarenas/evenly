import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const result = spawnSync(
  "supabase",
  ["gen", "types", "typescript", "--local"],
  { encoding: "utf8" },
);
if (result.status !== 0 || !result.stdout.includes("export type Database")) {
  process.stderr.write(
    result.stderr || "Type generation failed; existing types were preserved.\n",
  );
  process.exit(1);
}
writeFileSync("src/types/database.ts", result.stdout);
