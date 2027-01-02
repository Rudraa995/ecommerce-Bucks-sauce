import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import {
  getAdminEnquiry,
  updateAdminEnquiryStatus,
  addAdminEnquiryNote,
  deleteAdminEnquiry,
} from "@/lib/server/enquiries-repository";
import type { EnquiryStatus } from "@/lib/admin/enquiries/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const { id } = await params;
  try {
    const enquiry = await getAdminEnquiry(id);
    if (!enquiry) return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    return NextResponse.json({ enquiry });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load enquiry." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Invalid data." }, { status: 400 });

  try {
    if (body.action === "status") {
      const enquiry = await updateAdminEnquiryStatus(id, body.status as EnquiryStatus);
      return NextResponse.json({ enquiry });
    }
    if (body.action === "note") {
      const session = JSON.parse(request.headers.get("x-bucks-admin-session") || "{}");
      const adminName = session.displayName || session.username || "Admin";
      const enquiry = await addAdminEnquiryNote(id, String(body.text ?? ""), adminName);
      return NextResponse.json({ enquiry });
    }
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update enquiry.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const { id } = await params;
  try {
    const ok = await deleteAdminEnquiry(id);
    if (!ok) return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not delete enquiry." }, { status: 500 });
  }
}