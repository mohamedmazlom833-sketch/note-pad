import { NextRequest } from "next/server";
import { handleApiError, json, requireApiUser } from "@/lib/api";
import { vaultStatus } from "@/lib/data/vault";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    return json({ status: await vaultStatus(user.id) });
  } catch (error) {
    return handleApiError(error);
  }
}
