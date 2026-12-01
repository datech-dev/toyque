import fs from "fs";
import path from "path";

/**
 * Fail-Fast Boot Verification — Ruha Aura
 * Verifies essential environment variables and directory structure on startup.
 */
export function verifyBootRequirements(): void {
  const isDev = process.env.NODE_ENV !== "production";

  const requiredVars = ["DATABASE_URL", "AUTH_SECRET"];

  const missing: string[] = [];
  for (const varName of requiredVars) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  if (missing.length > 0 && !isDev) {
    throw new Error(
      `FATAL: Missing required environment variables: ${missing.join(", ")}. Server cannot safely start.`
    );
  }

  // Verify and ensure private storage directory exists
  const privateStoragePath = path.resolve(process.cwd(), "storage/private");
  if (!fs.existsSync(privateStoragePath)) {
    fs.mkdirSync(privateStoragePath, { recursive: true });
  }
}

