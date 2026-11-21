import { NextRequest } from "next/server";
import { handleApiError, notFound, requireApiUser } from "@/lib/api";
import { revealVaultEntry } from "@/lib/data/vault";
import { idSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request);
    const { id } = await context.params;
    const parsed = idSchema.safeParse(id);
    if (!parsed.success) notFound("Vault entry");
    const secret = await revealVaultEntry(user.id, parsed.data);
    return Response.json(secret, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        Pragma: "no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
