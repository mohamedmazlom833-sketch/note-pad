import { NextRequest } from "next/server";
import { handleApiError, json, readJson, requireApiUser } from "@/lib/api";
import { sanitizeRichHtml } from "@/lib/sanitize";
import { uniqueTags } from "@/lib/utils";
import { createNote, getNoteCategories, listNotes } from "@/lib/data/notes";
import { noteCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    return json({ notes: listNotes(user.id), categories: getNoteCategories(user.id) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const input = await readJson(request, noteCreateSchema);
    const note = createNote(user.id, {
      ...input,
      contentHtml: sanitizeRichHtml(input.contentHtml),
      tags: uniqueTags(input.tags),
    });
    return json({ note }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
