import { NextRequest } from "next/server";
import { handleApiError, json, readJson, requireApiUser } from "@/lib/api";
import { createIdea, listIdeas } from "@/lib/data/ideas";
import { uniqueTags } from "@/lib/utils";
import { ideaCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    const ideas = listIdeas(user.id);
    const categories = [...new Set(ideas.map((idea) => idea.category).filter(Boolean))].sort();
    const tags = [...new Set(ideas.flatMap((idea) => idea.tags))].sort();
    return json({ ideas, categories, tags });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const input = await readJson(request, ideaCreateSchema);
    const idea = createIdea(user.id, { ...input, tags: uniqueTags(input.tags) });
    return json({ idea }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
