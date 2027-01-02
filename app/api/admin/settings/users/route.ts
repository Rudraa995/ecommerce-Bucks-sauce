import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { getAdminUsers, inviteAdminUser } from "@/lib/server/settings-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  try {
    const users = await getAdminUsers();
    return NextResponse.json({ users });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load users." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as any;
  if (!body) return NextResponse.json({ error: "Invalid data." }, { status: 400 });
  try {
    const user = await inviteAdminUser({ name: body.name, email: body.email, role: body.role });
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not invite user.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}