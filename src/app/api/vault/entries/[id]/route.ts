import { NextRequest } from "next/server";
import { handleApiError, json, notFound, readJson, requireApiUser } from "@/lib/api";
import { deleteVaultEntry, getVaultEntry, updateVaultEntry } from "@/lib/data/vault";
import { idSchema, vaultEntryUpdateSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

async function parseId(context: RouteContext): Promise<string> {
  const { id } = await context.params;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound("Vault entry");
  return parsed.data;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    const input = await readJson(request, vaultEntryUpdateSchema);
    const entry = await updateVaultEntry(user.id, id, input);
    if (!entry) notFound("Vault entry");
    return json({ entry });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    if (!(await getVaultEntry(user.id, id))) notFound("Vault entry");
    await deleteVaultEntry(user.id, id);
    return json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
