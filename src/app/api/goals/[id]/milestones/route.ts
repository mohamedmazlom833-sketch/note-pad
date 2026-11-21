import { NextRequest } from "next/server";
import { handleApiError, json, notFound, readJson, requireApiUser } from "@/lib/api";
import { addMilestone, getGoal, goalBelongsToUser } from "@/lib/data/goals";
import { idSchema, milestoneCreateSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const { id } = await context.params;
    const parsed = idSchema.safeParse(id);
    if (!parsed.success) notFound("Goal");
    if (!goalBelongsToUser(user.id, parsed.data)) notFound("Goal");
    const input = await readJson(request, milestoneCreateSchema);
    const milestone = addMilestone(user.id, parsed.data, input.title);
    return json({ milestone, goal: getGoal(user.id, parsed.data) }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
