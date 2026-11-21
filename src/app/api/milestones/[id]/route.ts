import { NextRequest } from "next/server";
import { handleApiError, json, notFound, readJson, requireApiUser } from "@/lib/api";
import { deleteMilestone, getGoal, updateMilestone } from "@/lib/data/goals";
import { idSchema, milestoneUpdateSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

async function parseId(context: RouteContext): Promise<string> {
  const { id } = await context.params;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound("Milestone");
  return parsed.data;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    const input = await readJson(request, milestoneUpdateSchema);
    const milestone = updateMilestone(user.id, id, input);
    if (!milestone) notFound("Milestone");
    return json({ milestone, goal: getGoal(user.id, milestone.goalId) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    const goalId = deleteMilestone(user.id, id);
    if (!goalId) notFound("Milestone");
    return json({ ok: true, goal: getGoal(user.id, goalId) });
  } catch (error) {
    return handleApiError(error);
  }
}
