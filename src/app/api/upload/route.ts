import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { AuthenticationError, AuthorizationError } from "@/lib/errors";
import { storage } from "@/lib/storage";

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mimeType === "image/gif") {
    const header = buffer.subarray(0, 4).toString("ascii");
    return header === "GIF8";
  }
  return false;
}

export async function POST(req: NextRequest) {
  let staffUserId = "staff";
  try {
    // Enforce server-side authentication + staff role (OWNER, ADMIN, STAFF) before reading body or writing files
    const user = await requireStaff();
    staffUserId = user.id;
  } catch (err: unknown) {
    if (err instanceof AuthenticationError) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 401 }
      );
    }
    if (err instanceof AuthorizationError) {
      return NextResponse.json(
        { success: false, error: err.message },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  const { checkPersistentRateLimit, RateLimits } = await import("@/lib/rate-limiter");
  const rate = await checkPersistentRateLimit(
    `upload:${staffUserId}`,
    RateLimits.DOCUMENT_UPLOAD.limit,
    RateLimits.DOCUMENT_UPLOAD.windowSeconds
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { success: false, error: "Upload rate limit exceeded. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const files = formData.getAll("file") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json(
        { success: false, error: "No files uploaded." },
        { status: 400 }
      );
    }

    const uploadedResults: Array<{ url: string; key: string; filename: string }> = [];

    for (const file of files) {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        return NextResponse.json(
          {
            success: false,
            error: `Unsupported file type: ${file.type}. Allowed: JPEG, PNG, WebP, AVIF.`,
          },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          {
            success: false,
            error: `File ${file.name} exceeds the 5MB maximum limit.`,
          },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      if (!hasValidImageMagicBytes(buffer, file.type)) {
        return NextResponse.json(
          {
            success: false,
            error: `File ${file.name} failed binary signature validation.`,
          },
          { status: 400 }
        );
      }

      const result = await storage.upload(
        {
          buffer,
          filename: file.name,
          mimeType: file.type,
          size: file.size,
        },
        "products"
      );

      uploadedResults.push({
        url: result.url,
        key: result.key,
        filename: file.name,
      });
    }

    return NextResponse.json({
      success: true,
      files: uploadedResults,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process image upload." },
      { status: 500 }
    );
  }
}
