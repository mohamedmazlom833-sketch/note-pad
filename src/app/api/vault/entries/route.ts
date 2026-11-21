import { NextRequest } from "next/server";
import { handleApiError, json, readJson, requireApiUser } from "@/lib/api";
import { createVaultEntry, listVaultEntries, vaultStatus } from "@/lib/data/vault";
import { vaultEntryCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    return json({
      entries: await listVaultEntries(user.id),
      status: await vaultStatus(user.id),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const input = await readJson(request, vaultEntryCreateSchema);
    const entry = await createVaultEntry(user.id, input);
    return json({ entry }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
