import "server-only";

import { NextRequest } from "next/server";
import type { ZodType } from "zod";
import { getCurrentUser } from "./local-user";
import type { User } from "./types";

export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

const NO_STORE = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, {
    status,
    headers: { ...NO_STORE, ...headers },
  });
}

export function assertSameOrigin(request: NextRequest): void {
  const origin = request.headers.get("origin");
  if (origin) {
    let expected: string;
    try {
      expected = request.nextUrl.origin;
    } catch {
      expected = "";
    }
    if (!expected || origin !== expected) {
      throw new ApiError(403, "invalid_origin", "Request origin is not allowed.");
    }
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    throw new ApiError(403, "invalid_origin", "Cross-site requests are not allowed.");
  }
}

export async function requireApiUser(
  request: NextRequest,
  options: { mutation?: boolean } = {},
): Promise<User> {
  // This is a local single-user app with no cookies or sessions, so origin
  // checks are unnecessary and would block the Electron desktop shell.
  void request;
  void options;
  return getCurrentUser();
}

export async function readJson<T>(request: NextRequest, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, "invalid_json", "The request body must be valid JSON.");
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.map(String).join(".") || "_root";
      if (!fields[key]) fields[key] = issue.message;
    }
    throw new ApiError(422, "validation_failed", "Please check the submitted fields.", fields);
  }
  return parsed.data;
}

export function handleApiError(error: unknown): Response {
  if (error instanceof ApiError) {
    return json(
      { error: error.message, code: error.code, ...(error.fields ? { fields: error.fields } : {}) },
      error.status,
    );
  }

  console.error(
    "[api] Unhandled error:",
    error instanceof Error ? error.name : "Unknown error",
  );

  return json(
    { error: "Something went wrong. Please try again.", code: "server_error" },
    500,
  );
}

export function notFound(entity = "Resource"): never {
  throw new ApiError(404, "not_found", `${entity} was not found.`);
}

export function parseSinceParam(request: NextRequest): Date | null {
  const value = request.nextUrl.searchParams.get("from");
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
