import { NextResponse } from "next/server";
import { subscribePublic } from "@/lib/server/subscribers-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid data." }, { status: 400 });
  try {
    const subscriber = await subscribePublic(String(body.email ?? ""), (body.source as any) || "Footer");
    return NextResponse.json({ ok: true, id: subscriber.id }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not subscribe.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}