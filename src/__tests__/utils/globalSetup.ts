import { execSync } from "child_process";
import { existsSync, unlinkSync } from "fs";
import { resolve } from "path";

const TEST_DB_PATH = resolve(process.cwd(), "prisma", "test.db");

export default async function globalSetup(): Promise<void> {
	if (existsSync(TEST_DB_PATH)) {
		unlinkSync(TEST_DB_PATH);
	}

	execSync("bunx prisma migrate deploy", {
		env: {
			...process.env,
			DATABASE_URL: `file:${resolve(process.cwd(), "prisma", "test.db")}`,
		},
		stdio: "inherit",
	});
}
