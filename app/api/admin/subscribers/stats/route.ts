import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { getAdminSubscriberStats } from "@/lib/server/subscribers-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  try {
    const stats = await getAdminSubscriberStats();
    return NextResponse.json(stats);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load subscriber stats." }, { status: 500 });
  }
}