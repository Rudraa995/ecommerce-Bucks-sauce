import { NextResponse } from "next/server";
import { getProductMedia } from "@/lib/server/products-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numericId = /^\d+$/.test(id) ? Number(id) : NaN;
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  try {
    const media = await getProductMedia(numericId);
    if (!media) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }
    return new NextResponse(new Uint8Array(media.data), {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "Content-Length": String(media.data.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load image." }, { status: 500 });
  }
}
