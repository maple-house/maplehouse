import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import * as functions from "../database/functions";
import * as triggers from "../database/triggers";
import * as indexes from "../database/indexes";
import { seeds } from "../database/seeds";

const OUT = "drizzle/migrations";
const HASH_FILE = "drizzle/routines.sha256";
const run = (cmd: string) => execSync(cmd, { stdio: "inherit" });

// 1. Tables + views: normal Drizzle diff.
run("npx drizzle-kit generate");

// 2. Functions before triggers, since triggers call functions. Indexes the Drizzle diff cannot write.
const sql = [
	...Object.values(functions),
	...Object.values(triggers),
	...Object.values(indexes),
	seeds,
]
	.map((s) => s.trim())
	.join("\n--> statement-breakpoint\n");

const hash = createHash("sha256").update(sql).digest("hex");
if (!sql || (existsSync(HASH_FILE) && readFileSync(HASH_FILE, "utf8") === hash)) {
	console.log("Functions/triggers unchanged.");
	process.exit(0);
}

run("npx drizzle-kit generate --custom --name=routines");
const { entries } = JSON.parse(readFileSync(`${OUT}/meta/_journal.json`, "utf8"));
const tag = entries.at(-1).tag;
writeFileSync(`${OUT}/${tag}.sql`, sql + "\n");
writeFileSync(HASH_FILE, hash);
console.log(`Functions/triggers written to ${OUT}/${tag}.sql`);
