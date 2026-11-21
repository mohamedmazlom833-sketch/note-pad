import { NextRequest } from "next/server";
import { handleApiError, json, notFound, requireApiUser } from "@/lib/api";
import { deleteJournal, getJournalById } from "@/lib/data/journal";
import { idSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const { id } = await context.params;
    const parsed = idSchema.safeParse(id);
    if (!parsed.success) notFound("Journal entry");
    if (!getJournalById(user.id, parsed.data)) notFound("Journal entry");
    deleteJournal(user.id, parsed.data);
    return json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
