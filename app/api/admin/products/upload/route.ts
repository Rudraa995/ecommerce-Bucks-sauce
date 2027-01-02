import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/server/admin-auth";
import { createProductMedia } from "@/lib/server/products-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export async function POST(request: Request) {
  const denied = requireAdminSession(request);
  if (denied) return denied;

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Upload a JPG, PNG, WebP, GIF or AVIF image." },
      { status: 400 },
    );
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Image must be smaller than 8 MB." },
      { status: 400 },
    );
  }

  try {
    const data = Buffer.from(await file.arrayBuffer());
    const media = await createProductMedia({
      filename: file.name || null,
      mimeType: file.type,
      byteSize: data.byteLength,
      data,
    });
    return NextResponse.json({
      image: { id: `media-${media.id}`, url: media.url },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not upload image." }, { status: 500 });
  }
}
