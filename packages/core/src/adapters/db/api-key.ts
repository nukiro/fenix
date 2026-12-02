import { createHash, randomBytes } from "node:crypto";

// The prefix lets secret scanners spot leaked keys.
const PREFIX = "fenix_";
const KEY_BYTES = 32;

export const generateApiKey = (): string =>
  `${PREFIX}${randomBytes(KEY_BYTES).toString("base64url")}`;

/** Only this hash is stored: keys are long and random, so a fast hash is enough (HARDENING.md). */
export const hashApiKey = (key: string): string => createHash("sha256").update(key).digest("hex");
