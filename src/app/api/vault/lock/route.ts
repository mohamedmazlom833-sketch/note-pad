import { NextRequest } from "next/server";
import { handleApiError, json, requireApiUser } from "@/lib/api";
import { lockVault, vaultStatus } from "@/lib/data/vault";

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    await lockVault(user.id);
    return json({ status: await vaultStatus(user.id) });
  } catch (error) {
    return handleApiError(error);
  }
}
