import { NextRequest } from "next/server";
import { handleApiError, json, readJson, requireApiUser } from "@/lib/api";
import { resetVault, vaultStatus } from "@/lib/data/vault";
import { vaultResetSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    await readJson(request, vaultResetSchema);
    await resetVault(user.id);
    return json({ status: await vaultStatus(user.id) });
  } catch (error) {
    return handleApiError(error);
  }
}
