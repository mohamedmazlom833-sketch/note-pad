import { NextRequest } from "next/server";
import { ApiError, handleApiError, json, requireApiUser } from "@/lib/api";
import { demoDataAllowed, seedDemoContent, userHasContent } from "@/lib/data/demo";

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    if (!demoDataAllowed()) {
      throw new ApiError(403, "demo_disabled", "Starter content is disabled in this environment.");
    }
    if (userHasContent(user.id)) {
      throw new ApiError(
        409,
        "workspace_not_empty",
        "Starter content can only be added to an empty workspace.",
      );
    }
    const result = seedDemoContent(user.id);
    return json(result, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
