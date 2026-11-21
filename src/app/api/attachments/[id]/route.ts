import fs from "node:fs";
import { NextRequest } from "next/server";
import { ApiError, handleApiError, json, notFound, requireApiUser } from "@/lib/api";
import { deleteAttachment, getAttachmentFile } from "@/lib/data/attachments";
import { idSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

async function parseId(context: RouteContext): Promise<string> {
  const { id } = await context.params;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound("Attachment");
  return parsed.data;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request);
    const id = await parseId(context);
    const file = getAttachmentFile(user.id, id);
    if (!file) notFound("Attachment");
    const buffer = fs.readFileSync(file.absolutePath);
    const safeName = encodeURIComponent(file.meta.filename);
    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": file.meta.mimeType,
        "Content-Length": String(buffer.byteLength),
        "Content-Disposition": `inline; filename*=UTF-8''${safeName}`,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    const deleted = deleteAttachment(user.id, id);
    if (!deleted) throw new ApiError(404, "not_found", "Attachment was not found.");
    return json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
