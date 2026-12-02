import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import { AuthenticationError, AuthorizationError } from "@/lib/errors";

const mockRequireStaff = vi.fn();
const mockUpload = vi.fn();

vi.mock("@/lib/auth", () => ({
  requireStaff: () => mockRequireStaff(),
}));

vi.mock("@/lib/storage", () => ({
  storage: {
    upload: (...args: unknown[]) => mockUpload(...args),
  },
}));

describe("POST /api/upload Authorization Guard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function buildRequestWithSpyFormData() {
    const formDataSpy = vi.fn(async () => {
      const fd = new FormData();
      fd.append(
        "file",
        new File([Buffer.from("fake-png-bytes")], "test.png", {
          type: "image/png",
        })
      );
      return fd;
    });

    const req = new NextRequest("http://localhost:3000/api/upload", {
      method: "POST",
    });
    (req as unknown as { formData: typeof formDataSpy }).formData = formDataSpy;
    return { req, formDataSpy };
  }

  it("returns 401 for unauthenticated requests before reading body or writing files", async () => {
    mockRequireStaff.mockRejectedValueOnce(
      new AuthenticationError("Authentication required or session revoked")
    );
    const { POST } = await import("@/app/api/upload/route");
    const { req, formDataSpy } = buildRequestWithSpyFormData();

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(401);
    expect(json.success).toBe(false);
    expect(formDataSpy).not.toHaveBeenCalled();
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it("returns 403 for authenticated CUSTOMER before reading body or writing files", async () => {
    mockRequireStaff.mockRejectedValueOnce(
      new AuthorizationError("Staff privileges required to access internal operations")
    );
    const { POST } = await import("@/app/api/upload/route");
    const { req, formDataSpy } = buildRequestWithSpyFormData();

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(403);
    expect(json.success).toBe(false);
    expect(formDataSpy).not.toHaveBeenCalled();
    expect(mockUpload).not.toHaveBeenCalled();
  });

  it.each([UserRole.OWNER, UserRole.ADMIN, UserRole.STAFF])(
    "allows authenticated %s upload and returns uploaded file metadata",
    async (role) => {
      mockRequireStaff.mockResolvedValueOnce({
        id: "user_1",
        email: "staff@ruhaaura.com",
        name: "Staff Member",
        role,
        tokenVersion: 1,
      });
      mockUpload.mockResolvedValueOnce({
        url: "/uploads/products/test-123.png",
        key: "products/test-123.png",
        size: 14,
        mimeType: "image/png",
      });

      const { POST } = await import("@/app/api/upload/route");
      const { req, formDataSpy } = buildRequestWithSpyFormData();

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.files[0].url).toBe("/uploads/products/test-123.png");
      expect(formDataSpy).toHaveBeenCalledTimes(1);
      expect(mockUpload).toHaveBeenCalledTimes(1);
    }
  );
});

