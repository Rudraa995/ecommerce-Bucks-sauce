import { NextResponse } from "next/server";
import { createPublicEnquiry } from "@/lib/server/enquiries-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid enquiry data." }, { status: 400 });
  }
  try {
    const enquiry = await createPublicEnquiry(body);
    return NextResponse.json({ ok: true, id: enquiry.id }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not submit enquiry.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}