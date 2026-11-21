import { NextRequest } from "next/server";
import { ApiError, handleApiError, json, readJson, requireApiUser } from "@/lib/api";
import { unlockVault, vaultStatus } from "@/lib/data/vault";
import { consumeRateLimit, rateLimitLabel, resetRateLimit } from "@/lib/rate-limit";
import { vaultUnlockSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const bucket = rateLimitLabel("vault-unlock", user.id);
    const limit = consumeRateLimit(bucket, 8, 15 * 60 * 1000);
    if (!limit.allowed) {
      throw new ApiError(429, "rate_limited", "Too many attempts. Please try again later.");
    }
    const input = await readJson(request, vaultUnlockSchema);
    await unlockVault(user.id, input.masterPassword);
    resetRateLimit(bucket);
    return json({ status: await vaultStatus(user.id) });
  } catch (error) {
    return handleApiError(error);
  }
}
