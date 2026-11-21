import { NextRequest } from "next/server";
import { handleApiError, json, requireApiUser } from "@/lib/api";
import { globalSearch } from "@/lib/data/search";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    const query = request.nextUrl.searchParams.get("q") ?? "";
    return json({ results: globalSearch(user.id, query) });
  } catch (error) {
    return handleApiError(error);
  }
}
