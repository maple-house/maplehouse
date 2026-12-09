import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

export default defineConfig({
	schema: "./database/*.table.ts",
	out: "./drizzle/migrations",
	dialect: "postgresql",
	dbCredentials: { url: process.env.DATABASE_URL! },
});
