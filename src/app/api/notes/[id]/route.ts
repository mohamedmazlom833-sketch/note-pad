import { NextRequest } from "next/server";
import { handleApiError, json, notFound, readJson, requireApiUser } from "@/lib/api";
import { deleteNote, getNote, updateNote } from "@/lib/data/notes";
import { removeStoredFiles } from "@/lib/data/attachments";
import { sanitizeRichHtml } from "@/lib/sanitize";
import { uniqueTags } from "@/lib/utils";
import { idSchema, noteUpdateSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

async function parseId(context: RouteContext): Promise<string> {
  const { id } = await context.params;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound("Note");
  return parsed.data;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request);
    const id = await parseId(context);
    const note = getNote(user.id, id);
    if (!note) notFound("Note");
    return json({ note });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    const input = await readJson(request, noteUpdateSchema);
    const note = updateNote(user.id, id, {
      ...input,
      ...(input.contentHtml !== undefined
        ? { contentHtml: sanitizeRichHtml(input.contentHtml) }
        : {}),
      ...(input.tags !== undefined ? { tags: uniqueTags(input.tags) } : {}),
    });
    if (!note) notFound("Note");
    return json({ note });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    if (!getNote(user.id, id)) notFound("Note");
    const files = deleteNote(user.id, id);
    removeStoredFiles(files);
    return json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
