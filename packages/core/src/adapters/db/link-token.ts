import { createHash, randomBytes } from "node:crypto";
import type { LinkToken } from "../../use-cases/send-survey.ts";

const TOKEN_BYTES = 32;

/**
 * 256 random bits for the survey link. Only the SHA-256 hash is stored: tokens are long and
 * random, so a fast hash is enough (HARDENING.md, Survey links).
 */
export const generateLinkToken = (): LinkToken => {
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  return { token, tokenHash: createHash("sha256").update(token).digest("hex") };
};
