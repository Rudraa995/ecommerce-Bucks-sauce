import { NextResponse } from "next/server";

export class RequestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RequestValidationError";
  }
}

export class ResourceNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResourceNotFoundError";
  }
}

/**
 * Maps repository errors to the admin API error response shape:
 * validation -> 400, missing resource -> 404, anything else -> logged 500.
 */
export function toErrorResponse(error: unknown, fallback: string): NextResponse {
  if (error instanceof RequestValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (error instanceof ResourceNotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
  console.error(error);
  return NextResponse.json({ error: fallback }, { status: 500 });
}
