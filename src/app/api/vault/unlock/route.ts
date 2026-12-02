import { NextRequest } from "next/server";
import { handleApiError, json, requireApiUser } from "@/lib/api";
import { unlockVault, vaultStatus } from "@/lib/data/vault";

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    await unlockVault(user.id);
    return json({ status: await vaultStatus() });
  } catch (error) {
    return handleApiError(error);
  }
}
