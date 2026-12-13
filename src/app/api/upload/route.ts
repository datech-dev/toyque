import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { AuthenticationError, AuthorizationError } from "@/lib/errors";
import { storage } from "@/lib/storage";

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const ALLOWED_DOC_TYPES = ["application/pdf"];
const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
];
const ALLOWED_MIME_TYPES = [
  ...ALLOWED_IMAGE_TYPES,
  ...ALLOWED_DOC_TYPES,
  ...ALLOWED_VIDEO_TYPES,
];

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_DOC_SIZE = 20 * 1024 * 1024; // 20MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

function getMaxSizeForMime(mimeType: string): number {
  if (ALLOWED_VIDEO_TYPES.includes(mimeType)) return MAX_VIDEO_SIZE;
  if (ALLOWED_DOC_TYPES.includes(mimeType)) return MAX_DOC_SIZE;
  return MAX_IMAGE_SIZE;
}

function hasValidMagicBytes(buffer: Buffer, mimeType: string): boolean {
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
    return buffer.subarray(0, 4).toString("ascii") === "GIF8";
  }
  if (mimeType === "application/pdf") {
    return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  }
  if (mimeType === "video/mp4" || mimeType === "video/quicktime") {
    return buffer.subarray(4, 8).toString("ascii") === "ftyp";
  }
  if (mimeType === "video/webm") {
    return (
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    );
  }
  return false;
}

export async function POST(req: NextRequest) {
  let staffUserId = "staff";
  try {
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
    const folder = (formData.get("folder") as string | null)?.trim() || "products";

    if (!files || files.length === 0) {
      return NextResponse.json(
        { success: false, error: "No files uploaded." },
        { status: 400 }
      );
    }

    const uploadedResults: Array<{
      url: string;
      key: string;
      filename: string;
      mimeType: string;
      size: number;
    }> = [];

    for (const file of files) {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        return NextResponse.json(
          {
            success: false,
            error: `Unsupported file type: ${file.type}. Allowed: JPEG, PNG, WebP, GIF, PDF, MP4, WebM, MOV.`,
          },
          { status: 400 }
        );
      }

      const maxSize = getMaxSizeForMime(file.type);
      if (file.size > maxSize) {
        return NextResponse.json(
          {
            success: false,
            error: `File ${file.name} exceeds the ${Math.round(maxSize / (1024 * 1024))}MB maximum limit.`,
          },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      if (!hasValidMagicBytes(buffer, file.type)) {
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
        folder
      );

      uploadedResults.push({
        url: result.url,
        key: result.key,
        filename: file.name,
        mimeType: file.type,
        size: file.size,
      });
    }

    return NextResponse.json({
      success: true,
      files: uploadedResults,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process file upload." },
      { status: 500 }
    );
  }
}
