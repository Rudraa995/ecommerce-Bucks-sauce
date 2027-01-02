import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { updateAdminUserStatus, updateAdminUserRole } from "@/lib/server/settings-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as any;
  if (!body) return NextResponse.json({ error: "Invalid data." }, { status: 400 });
  try {
    if (body.status) {
      const user = await updateAdminUserStatus(id, body.status);
      return NextResponse.json({ user });
    }
    if (body.role) {
      const user = await updateAdminUserRole(id, body.role);
      return NextResponse.json({ user });
    }
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update user.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}