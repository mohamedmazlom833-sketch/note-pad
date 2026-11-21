import { NextRequest } from "next/server";
import { handleApiError, json, notFound, readJson, requireApiUser } from "@/lib/api";
import { deleteGoal, getGoal, updateGoal } from "@/lib/data/goals";
import { goalUpdateSchema, idSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

async function parseId(context: RouteContext): Promise<string> {
  const { id } = await context.params;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound("Goal");
  return parsed.data;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request);
    const id = await parseId(context);
    const goal = getGoal(user.id, id);
    if (!goal) notFound("Goal");
    return json({ goal });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    const input = await readJson(request, goalUpdateSchema);
    const goal = updateGoal(user.id, id, {
      ...input,
      ...(input.deadline !== undefined ? { deadline: input.deadline ?? null } : {}),
    });
    if (!goal) notFound("Goal");
    return json({ goal });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    if (!getGoal(user.id, id)) notFound("Goal");
    deleteGoal(user.id, id);
    return json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
