import { NextRequest } from "next/server";
import { handleApiError, json, notFound, readJson, requireApiUser } from "@/lib/api";
import { deleteIdea, getIdea, updateIdea } from "@/lib/data/ideas";
import { uniqueTags } from "@/lib/utils";
import { idSchema, ideaUpdateSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

async function parseId(context: RouteContext): Promise<string> {
  const { id } = await context.params;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound("Idea");
  return parsed.data;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request);
    const id = await parseId(context);
    const idea = getIdea(user.id, id);
    if (!idea) notFound("Idea");
    return json({ idea });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    const input = await readJson(request, ideaUpdateSchema);
    const idea = updateIdea(user.id, id, {
      ...input,
      ...(input.tags !== undefined ? { tags: uniqueTags(input.tags) } : {}),
    });
    if (!idea) notFound("Idea");
    return json({ idea });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    if (!getIdea(user.id, id)) notFound("Idea");
    deleteIdea(user.id, id);
    return json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
