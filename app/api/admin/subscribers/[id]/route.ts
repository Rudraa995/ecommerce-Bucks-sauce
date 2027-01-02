import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { updateAdminSubscriberStatus, deleteAdminSubscriber } from "@/lib/server/subscribers-repository";
import type { SubscriberStatus } from "@/lib/admin/subscribers/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid data." }, { status: 400 });
  try {
    if (body.status) {
      const subscriber = await updateAdminSubscriberStatus(id, body.status as SubscriberStatus);
      return NextResponse.json({ subscriber });
    }
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update subscriber.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const { id } = await params;
  try {
    const ok = await deleteAdminSubscriber(id);
    if (!ok) return NextResponse.json({ error: "Subscriber not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not delete subscriber." }, { status: 500 });
  }
}