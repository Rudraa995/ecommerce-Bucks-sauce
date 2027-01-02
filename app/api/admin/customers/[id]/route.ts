import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { getAdminCustomer } from "@/lib/server/customers-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const { id } = await params;
  try {
    const result = await getAdminCustomer(id);
    if (!result) return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load customer." }, { status: 500 });
  }
}