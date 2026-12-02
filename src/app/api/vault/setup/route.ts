import { NextRequest } from "next/server";
import { handleApiError, json, requireApiUser } from "@/lib/api";
import { setupVault, vaultStatus } from "@/lib/data/vault";

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    await setupVault(user.id);
    return json({ status: await vaultStatus() }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
