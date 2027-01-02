import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { getAdminOrder, updateAdminOrderStatus, updateAdminPaymentStatus, updateAdminOrderShipment, addAdminOrderRefund } from "@/lib/server/orders-repository";
import type { OrderStatus, PaymentStatus } from "@/lib/admin/orders/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireAdminSession(request);
  if (denied) return denied;
  const { id } = await params;
  try {
    const order = await getAdminOrder(id);
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    return NextResponse.json({ order });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load order." }, { status: 500 });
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
      const order = await updateAdminOrderStatus(id, body.status as OrderStatus);
      return NextResponse.json({ order });
    }
    if (body.action === "paymentStatus") {
      const order = await updateAdminPaymentStatus(id, body.paymentStatus as PaymentStatus);
      return NextResponse.json({ order });
    }
    if (body.action === "ship") {
      const order = await updateAdminOrderShipment(id, String(body.courier ?? ""), String(body.trackingNumber ?? ""));
      return NextResponse.json({ order });
    }
    if (body.action === "refund") {
      const order = await addAdminOrderRefund(id, Number(body.amount), String(body.reason ?? ""));
      return NextResponse.json({ order });
    }
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update order.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}