"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Images,
  Upload,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { linkBulkProductPhotosAction } from "@/actions/bulk-product.actions";

interface BulkPhotoUploadModalProps {
  onClose: () => void;
}

interface LinkReport {
  matched: Array<{ code: string; name: string; filename: string; url: string }>;
  unmatched: string[];
}

const BATCH_SIZE = 10;

export function BulkPhotoUploadModal({ onClose }: BulkPhotoUploadModalProps) {
  const router = useRouter();
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [report, setReport] = useState<LinkReport | null>(null);

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList).filter((f) =>
      ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(f.type)
    );

    if (files.length === 0) {
      setError("Please select valid image files (JPEG, PNG, WebP, or GIF).");
      return;
    }

    setUploading(true);
    setError("");
    setReport(null);

    try {
      const uploadedEntries: Array<{ filename: string; url: string }> = [];

      for (let i = 0; i < files.length; i += BATCH_SIZE) {
        const batch = files.slice(i, i + BATCH_SIZE);
        setProgress(
          `Uploading ${Math.min(i + batch.length, files.length)} of ${files.length} photo(s)...`
        );

        const fd = new FormData();
        fd.append("folder", "bulk-products");
        for (const file of batch) {
          fd.append("file", file);
        }

        const res = await fetch("/api/upload", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok || !data.success || !Array.isArray(data.files)) {
          throw new Error(data.error || "Image upload failed.");
        }

        for (const f of data.files) {
          uploadedEntries.push({
            filename: f.filename,
            url: f.url,
          });
        }
      }

      setProgress("Matching photos to bulk item codes...");
      const linkRes = await linkBulkProductPhotosAction(uploadedEntries);
      if (!linkRes.success || !linkRes.data) {
        throw new Error(linkRes.error || "Failed to link photos to bulk items.");
      }

      setReport(linkRes.data);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setProgress("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Images className="w-5 h-5 text-indigo-600" />
            <div>
              <h2 className="text-base font-bold font-heading">Bulk Upload Photos</h2>
              <p className="text-[11px] text-muted-foreground">
                Name each photo after its item code (e.g. RG-001.jpg) to auto-link.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-muted"
            aria-label="Close bulk photo modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-muted/40 border border-border text-[11px] text-muted-foreground">
            <strong className="text-foreground">How matching works:</strong> Filename without extension (case-insensitive) matches your Bulk Catalog{" "}
            <code className="px-1 py-0.5 rounded bg-background border border-border font-mono">
              code
            </code>
            . Example: <code className="font-mono">rg-001.webp</code> → links to{" "}
            <code className="font-mono">RG-001</code>.
          </div>

          {!report && (
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void processFiles(e.dataTransfer.files);
              }}
              className={`flex flex-col items-center justify-center p-8 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
                dragging
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/60 bg-muted/20"
              }`}
            >
              {uploading ? (
                <>
                  <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
                  <span className="font-semibold text-foreground">{progress}</span>
                </>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                  <span className="font-semibold text-foreground">
                    Drag &amp; drop multiple photos here, or click to browse
                  </span>
                  <span className="text-[11px] text-muted-foreground mt-1">
                    JPEG, PNG, WebP, GIF · Uploaded in batches of {BATCH_SIZE}
                  </span>
                </>
              )}
              <input
                type="file"
                multiple
                disabled={uploading}
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={(e) => void processFiles(e.target.files)}
                className="hidden"
              />
            </label>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {report && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                  <p className="text-[11px] text-emerald-700 font-medium">Matched &amp; Linked</p>
                  <p className="text-xl font-bold text-emerald-800">{report.matched.length}</p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-center">
                  <p className="text-[11px] text-amber-700 font-medium">Unmatched Files</p>
                  <p className="text-xl font-bold text-amber-800">{report.unmatched.length}</p>
                </div>
              </div>

              {report.matched.length > 0 && (
                <div className="border border-emerald-200 rounded-xl bg-emerald-50/40 p-3 max-h-40 overflow-y-auto space-y-1.5">
                  <p className="font-bold text-emerald-800 text-[11px] flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Linked Photos:
                  </p>
                  {report.matched.map((m) => (
                    <div key={m.code} className="text-[11px] text-emerald-900 flex justify-between gap-2">
                      <span className="truncate">
                        <strong className="font-mono">{m.code}</strong> — {m.name}
                      </span>
                      <span className="font-mono text-emerald-700 shrink-0">{m.filename}</span>
                    </div>
                  ))}
                </div>
              )}

              {report.unmatched.length > 0 && (
                <div className="border border-amber-200 rounded-xl bg-amber-50/50 p-3 max-h-32 overflow-y-auto space-y-1">
                  <p className="font-bold text-amber-800 text-[11px]">
                    No matching code found for:
                  </p>
                  <p className="text-[11px] text-amber-900 font-mono break-all">
                    {report.unmatched.join(", ")}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-border flex justify-end gap-2 bg-muted/20">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-muted"
          >
            {report ? "Done" : "Cancel"}
          </button>
        </div>
      </div>
    </div>
  );
}
