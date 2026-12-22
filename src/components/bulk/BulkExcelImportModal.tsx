"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileSpreadsheet,
  Download,
  Upload,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface PreviewResponse {
  success: boolean;
  totalRows: number;
  validCount: number;
  toCreate: number;
  toUpdate: number;
  errors: Array<{ rowNumber: number; code: string | null; message: string }>;
  sampleRows: Array<{
    rowNumber: number;
    code: string | null;
    name: string;
    category: string;
    bulkPrice: string;
    moq: number;
    action: "CREATE" | "UPDATE";
  }>;
  error?: string;
}

interface CommitResponse {
  success: boolean;
  createdCount: number;
  updatedCount: number;
  failedCount: number;
  errors: Array<{ rowNumber: number; code: string | null; message: string }>;
  error?: string;
}

interface BulkExcelImportModalProps {
  onClose: () => void;
}

export function BulkExcelImportModal({ onClose }: BulkExcelImportModalProps) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [result, setResult] = useState<CommitResponse | null>(null);

  const handleFileChange = async (selected: File | null) => {
    setFile(selected);
    setPreview(null);
    setResult(null);
    setError("");
    if (!selected) return;

    if (!selected.name.toLowerCase().endsWith(".xlsx")) {
      setError("Please select an Excel (.xlsx) file.");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("file", selected);
      fd.append("mode", "preview");
      const res = await fetch("/api/bulk-catalog/import", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as PreviewResponse;
      if (!res.ok || !data.success) {
        setError(data.error || "Failed to validate Excel file.");
        return;
      }
      setPreview(data);
    } catch {
      setError("Network error while reading Excel file.");
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!file) return;
    setCommitting(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mode", "commit");
      const res = await fetch("/api/bulk-catalog/import", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as CommitResponse;
      if (!res.ok || !data.success) {
        setError(data.error || "Failed to import Excel file.");
        return;
      }
      setResult(data);
      router.refresh();
    } catch {
      setError("Network error while importing Excel file.");
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold font-heading">Import Bulk Catalog from Excel</h2>
              <p className="text-[11px] text-muted-foreground">
                Upload one .xlsx sheet to create or update return gift items (upserted by code).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-muted"
            aria-label="Close Excel import modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Template step */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-muted/40 border border-border">
            <div>
              <p className="font-semibold text-foreground">Step 1: Use the formatted template</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Includes headers, sample row, and photo naming instructions.
              </p>
            </div>
            <a
              href="/api/bulk-catalog/template"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-background hover:bg-muted font-semibold shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download Template
            </a>
          </div>

          {/* File picker */}
          {!result && (
            <label className="flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed border-border hover:border-primary/60 bg-muted/20 cursor-pointer transition-colors">
              {loading ? (
                <Loader2 className="w-7 h-7 animate-spin text-primary mb-2" />
              ) : (
                <Upload className="w-7 h-7 text-muted-foreground mb-2" />
              )}
              <span className="font-semibold text-foreground">
                {file ? file.name : "Step 2: Choose Excel (.xlsx) file to validate"}
              </span>
              <span className="text-[11px] text-muted-foreground mt-1">
                Max 10 MB · Up to 5,000 rows · Re-uploads update existing items by code
              </span>
              <input
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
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

          {/* Preview */}
          {preview && !result && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                  <p className="text-[11px] text-emerald-700 font-medium">To Create</p>
                  <p className="text-xl font-bold text-emerald-800">{preview.toCreate}</p>
                </div>
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-center">
                  <p className="text-[11px] text-blue-700 font-medium">To Update</p>
                  <p className="text-xl font-bold text-blue-800">{preview.toUpdate}</p>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-center">
                  <p className="text-[11px] text-rose-700 font-medium">Row Errors</p>
                  <p className="text-xl font-bold text-rose-800">{preview.errors.length}</p>
                </div>
              </div>

              {preview.sampleRows.length > 0 && (
                <div className="border border-border rounded-xl overflow-hidden">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase">
                      <tr>
                        <th className="py-2 px-3">Row</th>
                        <th className="py-2 px-3">Action</th>
                        <th className="py-2 px-3">Code</th>
                        <th className="py-2 px-3">Name</th>
                        <th className="py-2 px-3 text-right">Bulk ₹</th>
                        <th className="py-2 px-3 text-right">MOQ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {preview.sampleRows.map((row) => (
                        <tr key={row.rowNumber}>
                          <td className="py-1.5 px-3 text-muted-foreground">{row.rowNumber}</td>
                          <td className="py-1.5 px-3">
                            <span
                              className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                                row.action === "CREATE"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {row.action}
                            </span>
                          </td>
                          <td className="py-1.5 px-3 font-mono">{row.code || "—"}</td>
                          <td className="py-1.5 px-3 truncate max-w-[180px]">{row.name}</td>
                          <td className="py-1.5 px-3 text-right font-mono">{row.bulkPrice}</td>
                          <td className="py-1.5 px-3 text-right font-mono">{row.moq}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {preview.errors.length > 0 && (
                <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 max-h-36 overflow-y-auto space-y-1">
                  <p className="font-bold text-rose-800 text-[11px]">
                    Skipped rows due to errors ({preview.errors.length}):
                  </p>
                  {preview.errors.slice(0, 20).map((err, i) => (
                    <p key={i} className="text-[11px] text-rose-700">
                      Row {err.rowNumber}
                      {err.code ? ` (${err.code})` : ""}: {err.message}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Final Result */}
          {result && (
            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
              <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
              <h3 className="text-sm font-bold text-emerald-900">Import Complete</h3>
              <p className="text-xs text-emerald-800">
                Created: <strong>{result.createdCount}</strong> · Updated:{" "}
                <strong>{result.updatedCount}</strong> · Failed/Skipped:{" "}
                <strong>{result.failedCount}</strong>
              </p>
              <p className="text-[11px] text-emerald-700 pt-1">
                Tip: Next, click <strong>Bulk Photos</strong> and drop all images named after their item code (e.g. RG-001.jpg).
              </p>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-border flex justify-end gap-2 bg-muted/20">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-border hover:bg-muted"
          >
            {result ? "Done" : "Cancel"}
          </button>
          {preview && !result && preview.validCount > 0 && (
            <button
              type="button"
              disabled={committing}
              onClick={handleCommit}
              className="px-5 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 inline-flex items-center gap-1.5"
            >
              {committing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Confirm &amp; Import {preview.validCount} Row{preview.validCount === 1 ? "" : "s"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
