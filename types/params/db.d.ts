import { db } from "@/lib/db/postgres";

declare global {
	type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
}

export {};
