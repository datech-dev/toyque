import fs from "fs/promises";
import path from "path";

export interface StorageFile {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  size: number;
}

export interface UploadResult {
  url: string;
  key: string;
  size: number;
  mimeType: string;
}

export interface StorageProvider {
  upload(file: StorageFile, folder?: string): Promise<UploadResult>;
  delete(key: string): Promise<boolean>;
  getUrl(key: string): string;
}

export function getUploadBaseDir(): string {
  const configured = process.env.UPLOAD_DIR?.trim();
  if (configured) {
    return path.resolve(configured);
  }
  return path.join(process.cwd(), "public", "uploads");
}

function sanitizeFolder(folder: string): string {
  const cleaned = folder
    .replace(/\\/g, "/")
    .split("/")
    .filter((seg) => seg && seg !== "." && seg !== "..")
    .map((seg) => seg.replace(/[^a-zA-Z0-9_-]/g, ""))
    .filter(Boolean)
    .join("/");
  return cleaned || "general";
}

class LocalStorageProvider implements StorageProvider {
  private baseDir: string;
  private publicPath: string;

  constructor() {
    this.baseDir = getUploadBaseDir();
    this.publicPath = "/api/uploads";
  }

  private async ensureDir(dirPath: string) {
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
    }
  }

  async upload(file: StorageFile, folder: string = "general"): Promise<UploadResult> {
    const safeFolder = sanitizeFolder(folder);
    const targetFolder = path.join(this.baseDir, safeFolder);
    await this.ensureDir(targetFolder);

    const ext = path.extname(file.filename).replace(/[^a-zA-Z0-9.]/g, "").toLowerCase();
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}${ext}`;
    const filePath = path.join(targetFolder, uniqueName);

    await fs.writeFile(filePath, file.buffer);

    const relativeKey = `${safeFolder}/${uniqueName}`;
    return {
      url: `${this.publicPath}/${relativeKey}`,
      key: relativeKey,
      size: file.size,
      mimeType: file.mimeType,
    };
  }

  async delete(key: string): Promise<boolean> {
    try {
      const normalized = path.normalize(key).replace(/^(\.\.(\/|\\|$))+/, "");
      const filePath = path.join(this.baseDir, normalized);
      if (!filePath.startsWith(this.baseDir)) return false;
      await fs.unlink(filePath);
      return true;
    } catch {
      return false;
    }
  }

  getUrl(key: string): string {
    return `${this.publicPath}/${key}`;
  }
}

// S3-compatible provider stub (ready to configure when AWS/R2 credentials are provided)
class S3StorageProvider implements StorageProvider {
  async upload(_file: StorageFile, _folder?: string): Promise<UploadResult> {
    throw new Error("S3 storage credentials not configured. Please use local storage or provide S3 credentials.");
  }

  async delete(_key: string): Promise<boolean> {
    return true;
  }

  getUrl(key: string): string {
    return `https://${process.env.STORAGE_BUCKET}.s3.${process.env.STORAGE_REGION}.amazonaws.com/${key}`;
  }
}

const providerType = process.env.STORAGE_PROVIDER || "local";
export const storage: StorageProvider =
  providerType === "s3" ? new S3StorageProvider() : new LocalStorageProvider();
