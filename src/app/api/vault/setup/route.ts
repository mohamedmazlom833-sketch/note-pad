import { NextRequest } from "next/server";
import { ApiError, handleApiError, json, readJson, requireApiUser } from "@/lib/api";
import { setupVault, vaultStatus } from "@/lib/data/vault";
import { consumeRateLimit, rateLimitLabel } from "@/lib/rate-limit";
import { vaultSetupSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const limit = consumeRateLimit(rateLimitLabel("vault-setup", user.id), 8, 15 * 60 * 1000);
    if (!limit.allowed) {
      throw new ApiError(429, "rate_limited", "Too many attempts. Please try again later.");
    }
    const input = await readJson(request, vaultSetupSchema);
    await setupVault(user.id, input.masterPassword);
    return json({ status: await vaultStatus(user.id) }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
