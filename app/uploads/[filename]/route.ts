import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params;
  if (!/^[a-f0-9-]{36}\.(png|jpg|webp)$/.test(filename))
    return new NextResponse("Not found", { status: 404 });
  try {
    const bytes = await readFile(`public/uploads/${filename}`);
    const type = filename.endsWith(".png")
      ? "image/png"
      : filename.endsWith(".jpg")
        ? "image/jpeg"
        : "image/webp";
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
