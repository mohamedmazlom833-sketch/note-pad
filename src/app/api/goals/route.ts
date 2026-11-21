import { NextRequest } from "next/server";
import { handleApiError, json, readJson, requireApiUser } from "@/lib/api";
import { createGoal, getGoalCategories, listGoals } from "@/lib/data/goals";
import { goalCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    return json({ goals: listGoals(user.id), categories: getGoalCategories(user.id) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const input = await readJson(request, goalCreateSchema);
    const goal = createGoal(
      user.id,
      {
        title: input.title,
        description: input.description,
        deadline: input.deadline ?? null,
        progress: input.progress,
        status: input.status,
        category: input.category,
        favorite: input.favorite,
      },
      input.milestones,
    );
    return json({ goal }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
