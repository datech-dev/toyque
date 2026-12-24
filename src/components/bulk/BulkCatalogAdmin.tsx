"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  ExternalLink,
  Package,
  Loader2,
  X,
  Upload,
  Clock,
  CheckCircle2,
  XCircle,
  Copy,
  Download,
  FileSpreadsheet,
  Images,
} from "lucide-react";
import { BulkExcelImportModal } from "@/components/bulk/BulkExcelImportModal";
import { BulkPhotoUploadModal } from "@/components/bulk/BulkPhotoUploadModal";
import {
  createBulkProductAction,
  updateBulkProductAction,
  deleteBulkProductAction,
  toggleBulkProductAvailabilityAction,
} from "@/actions/bulk-product.actions";
import type {
  AdminBulkProductItem,
  StoreProductCopyOption,
} from "@/services/bulk-buyer.service";
import { formatCurrency } from "@/lib/utils";

interface BulkCatalogAdminProps {
  initialItems: AdminBulkProductItem[];
  storeProducts: StoreProductCopyOption[];
}

interface FormState {
  id?: string;
  code: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  targetAgeGroup: string;
  packSize: string;
  moq: string;
  mrp: string;
  bulkPrice: string;
  leadTimeDays: string;
  leadTimeLabel: string;
  supplierName: string;
  supplierCost: string;
  isAvailable: boolean;
  isActive: boolean;
  sortOrder: string;
}

const DEFAULT_CATEGORIES = [
  "Return Gifts",
  "Toys",
  "Hair Accessories",
  "Jewellery",
  "Stationery",
  "Party Favours",
  "Combos",
];

function emptyForm(): FormState {
  return {
    code: "",
    name: "",
    category: "Return Gifts",
    description: "",
    imageUrl: "",
    targetAgeGroup: "",
    packSize: "",
    moq: "25",
    mrp: "",
    bulkPrice: "",
    leadTimeDays: "5",
    leadTimeLabel: "Ships in 5–7 days",
    supplierName: "",
    supplierCost: "",
    isAvailable: true,
    isActive: true,
    sortOrder: "0",
  };
}

export function BulkCatalogAdmin({
  initialItems,
  storeProducts,
}: BulkCatalogAdminProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [excelOpen, setExcelOpen] = useState(false);
  const [photosOpen, setPhotosOpen] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [copySearch, setCopySearch] = useState("");
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return initialItems;
    return initialItems.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.code && item.code.toLowerCase().includes(q)) ||
        (item.supplierName && item.supplierName.toLowerCase().includes(q))
    );
  }, [initialItems, search]);

  const filteredStoreProducts = useMemo(() => {
    const q = copySearch.trim().toLowerCase();
    if (!q) return storeProducts.slice(0, 40);
    return storeProducts
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [storeProducts, copySearch]);

  const openCreate = () => {
    setForm(emptyForm());
    setError("");
    setModalOpen(true);
  };

  const openEdit = (item: AdminBulkProductItem) => {
    setForm({
      id: item.id,
      code: item.code || "",
      name: item.name,
      category: item.category,
      description: item.description || "",
      imageUrl: item.imageUrl || "",
      targetAgeGroup: item.targetAgeGroup || "",
      packSize: item.packSize || "",
      moq: String(item.moq),
      mrp: item.mrp || "",
      bulkPrice: item.bulkPrice,
      leadTimeDays: String(item.leadTimeDays),
      leadTimeLabel: item.leadTimeLabel || "",
      supplierName: item.supplierName || "",
      supplierCost: item.supplierCost || "",
      isAvailable: item.isAvailable,
      isActive: item.isActive,
      sortOrder: String(item.sortOrder),
    });
    setError("");
    setModalOpen(true);
  };

  const applyCopyFromStore = (prod: StoreProductCopyOption) => {
    setForm({
      ...emptyForm(),
      code: `BLK-${prod.sku}`,
      name: prod.name,
      category: prod.category || "Return Gifts",
      description: prod.description || "",
      imageUrl: prod.imageUrl || "",
      targetAgeGroup: prod.targetAgeGroup || "",
      mrp: prod.mrp || prod.sellingPrice,
      bulkPrice: "",
    });
    setCopyOpen(false);
    setError("");
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      const uploadedUrl =
        data?.url ||
        data?.urls?.[0] ||
        data?.files?.[0]?.url ||
        (Array.isArray(data?.data) ? data.data[0]?.url : null);
      if (!res.ok || !uploadedUrl) {
        setError(data?.error || "Image upload failed");
        return;
      }
      setForm((prev) => ({ ...prev, imageUrl: uploadedUrl }));
    } catch {
      setError("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    const payload = {
      code: form.code.trim() || null,
      name: form.name.trim(),
      category: form.category.trim() || "Return Gifts",
      description: form.description.trim() || null,
      imageUrl: form.imageUrl.trim() || null,
      targetAgeGroup: form.targetAgeGroup.trim() || null,
      packSize: form.packSize.trim() || null,
      moq: Number(form.moq) || 25,
      mrp: form.mrp ? Number(form.mrp) : null,
      bulkPrice: Number(form.bulkPrice),
      leadTimeDays: Number(form.leadTimeDays) || 0,
      leadTimeLabel: form.leadTimeLabel.trim() || null,
      supplierName: form.supplierName.trim() || null,
      supplierCost: form.supplierCost ? Number(form.supplierCost) : null,
      isAvailable: form.isAvailable,
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder) || 0,
    };

    try {
      const res = form.id
        ? await updateBulkProductAction(form.id, payload)
        : await createBulkProductAction(payload);
      if (!res.success) {
        setError(res.error || "Failed to save bulk item");
        return;
      }
      setModalOpen(false);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailable = async (item: AdminBulkProductItem) => {
    setBusyId(item.id);
    await toggleBulkProductAvailabilityAction(item.id, !item.isAvailable);
    setBusyId(null);
    router.refresh();
  };

  const handleDelete = async (item: AdminBulkProductItem) => {
    if (!window.confirm(`Delete "${item.name}" from Bulk Catalog? This does not affect your B2C store.`)) {
      return;
    }
    setBusyId(item.id);
    await deleteBulkProductAction(item.id);
    setBusyId(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground font-heading">
            Return Gifts Catalog
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Isolated supplier-sourced catalog for Return Gifts (MOQ 25+). Publicly visible in the menu without affecting B2C warehouse stock or POS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/return-gifts"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-muted transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            View /return-gifts
          </Link>
          <a
            href="/api/bulk-catalog/export"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-muted transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export Excel
          </a>
          <button
            type="button"
            onClick={() => setExcelOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Import Excel
          </button>
          <button
            type="button"
            onClick={() => setPhotosOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 transition-colors"
          >
            <Images className="w-3.5 h-3.5" />
            Bulk Photos
          </button>
          <button
            type="button"
            onClick={() => {
              setCopySearch("");
              setCopyOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-border bg-background hover:bg-muted transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy from B2C Store
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Bulk Item
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-xl p-4 shadow-xs">
          <p className="text-xs text-muted-foreground font-medium">Total Bulk Items</p>
          <p className="text-2xl font-bold font-heading mt-1">{initialItems.length}</p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 shadow-xs">
          <p className="text-xs text-muted-foreground font-medium">Available at Supplier</p>
          <p className="text-2xl font-bold font-heading text-emerald-600 mt-1">
            {initialItems.filter((i) => i.isActive && i.isAvailable).length}
          </p>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 shadow-xs">
          <p className="text-xs text-muted-foreground font-medium">Hidden / Inactive</p>
          <p className="text-2xl font-bold font-heading text-slate-500 mt-1">
            {initialItems.filter((i) => !i.isActive).length}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, code, category, or supplier..."
          className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="w-10 h-10 text-muted-foreground/50 mx-auto mb-3" />
            <h2 className="text-sm font-semibold">No bulk catalog items yet</h2>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Add supplier-sourced return gift products here without cluttering your main B2C inventory.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-primary text-primary-foreground"
            >
              <Plus className="w-3.5 h-3.5" /> Add First Bulk Item
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/40 border-b border-border text-muted-foreground uppercase">
                <tr>
                  <th className="py-3 px-4 font-semibold">Item</th>
                  <th className="py-3 px-4 font-semibold">MOQ &amp; Lead Time</th>
                  <th className="py-3 px-4 font-semibold">Bulk Price</th>
                  <th className="py-3 px-4 font-semibold">Supplier (Internal)</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filtered.map((item) => {
                  const bulkNum = Number(item.bulkPrice);
                  const costNum = item.supplierCost ? Number(item.supplierCost) : null;
                  const margin = costNum !== null ? bulkNum - costNum : null;

                  return (
                    <tr key={item.id} className="hover:bg-muted/20">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg bg-muted overflow-hidden border border-border shrink-0 flex items-center justify-center">
                            {item.imageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package className="w-5 h-5 text-muted-foreground/50" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate max-w-[240px]">
                              {item.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {item.category}
                              {item.code ? ` · ${item.code}` : ""}
                              {item.packSize ? ` · ${item.packSize}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-semibold">MOQ: {item.moq} pcs</p>
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          {item.leadTimeLabel || `${item.leadTimeDays} days`}
                        </p>
                      </td>

                      <td className="py-3 px-4">
                        <p className="font-bold text-foreground">
                          {formatCurrency(bulkNum)}
                        </p>
                        {item.mrp && (
                          <p className="text-[11px] text-muted-foreground line-through">
                            MRP {formatCurrency(Number(item.mrp))}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <p className="text-foreground">
                          {item.supplierName || "—"}
                        </p>
                        {costNum !== null && (
                          <p className="text-[11px] text-muted-foreground">
                            Cost: {formatCurrency(costNum)}{" "}
                            {margin !== null && (
                              <span className={margin >= 0 ? "text-emerald-600 font-semibold" : "text-rose-600 font-semibold"}>
                                (Margin: {formatCurrency(margin)})
                              </span>
                            )}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleToggleAvailable(item)}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${
                              item.isAvailable
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
                            }`}
                          >
                            {item.isAvailable ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" /> Available
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3 h-3" /> Unavailable
                              </>
                            )}
                          </button>
                          {!item.isActive && (
                            <span className="text-[10px] text-slate-500 font-medium">
                              Hidden from /bulk
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="p-1.5 rounded-md hover:bg-muted text-foreground"
                            title="Edit item"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleDelete(item)}
                            className="p-1.5 rounded-md hover:bg-rose-50 text-rose-600"
                            title="Delete item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <h2 className="text-base font-bold font-heading">
                {form.id ? "Edit Bulk Item" : "Add Bulk / Return Gift Item"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4 text-xs">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Product Name *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Mini Pastel Stationery Gift Hamper"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Category *</label>
                  <input
                    required
                    list="bulk-category-suggestions"
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                  />
                  <datalist id="bulk-category-suggestions">
                    {DEFAULT_CATEGORIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Code / Supplier SKU (Optional)</label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="e.g. BLK-RG-001"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Bulk Price per Unit (₹) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.bulkPrice}
                    onChange={(e) => setForm({ ...form, bulkPrice: e.target.value })}
                    placeholder="e.g. 65"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Reference MRP (₹, Optional)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                    placeholder="e.g. 149"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">MOQ (Minimum 25 pcs) *</label>
                  <input
                    required
                    type="number"
                    min="25"
                    value={form.moq}
                    onChange={(e) => setForm({ ...form, moq: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Pack Size (Optional)</label>
                  <input
                    type="text"
                    value={form.packSize}
                    onChange={(e) => setForm({ ...form, packSize: e.target.value })}
                    placeholder="e.g. Single pc, Box of 12"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Lead Time Days</label>
                  <input
                    type="number"
                    min="0"
                    value={form.leadTimeDays}
                    onChange={(e) => setForm({ ...form, leadTimeDays: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Lead Time Label (shown to buyers)</label>
                  <input
                    type="text"
                    value={form.leadTimeLabel}
                    onChange={(e) => setForm({ ...form, leadTimeLabel: e.target.value })}
                    placeholder="e.g. Ships in 5–7 days"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Target Age Group (Optional)</label>
                  <input
                    type="text"
                    value={form.targetAgeGroup}
                    onChange={(e) => setForm({ ...form, targetAgeGroup: e.target.value })}
                    placeholder="e.g. 3-5 yrs, 6-8 yrs"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background font-mono"
                  />
                </div>
              </div>

              {/* Image URL / Upload */}
              <div>
                <label className="block font-semibold mb-1">Product Image</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="Paste image URL or upload file"
                    className="flex-1 px-3 py-2 rounded-lg border border-border bg-background"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-muted/50 hover:bg-muted cursor-pointer font-semibold">
                    {uploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Short Description (Optional)</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Highlights, included items, customization options..."
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                />
              </div>

              {/* Internal Supplier Details */}
              <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/70 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Internal Supplier Info (Hidden from Bulk Buyers)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Supplier Name / Contact</label>
                    <input
                      type="text"
                      value={form.supplierName}
                      onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
                      placeholder="e.g. Delhi Wholesale Traders"
                      className="w-full px-3 py-2 rounded-lg border border-amber-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Supplier Unit Cost (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.supplierCost}
                      onChange={(e) => setForm({ ...form, supplierCost: e.target.value })}
                      placeholder="e.g. 42"
                      className="w-full px-3 py-2 rounded-lg border border-amber-200 bg-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Visibility Toggles */}
              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span>Available from supplier</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="rounded border-border"
                  />
                  <span>Visible on /return-gifts</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border font-semibold hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-primary text-primary-foreground font-semibold hover:bg-primary/90 inline-flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {form.id ? "Save Changes" : "Add to Bulk Catalog"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Copy from B2C Store Modal */}
      {excelOpen && <BulkExcelImportModal onClose={() => setExcelOpen(false)} />}
      {photosOpen && <BulkPhotoUploadModal onClose={() => setPhotosOpen(false)} />}
      {copyOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold font-heading">Copy from B2C Store</h2>
                <p className="text-[11px] text-muted-foreground">
                  Creates an independent copy in Bulk Catalog (B2C product stays untouched).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCopyOpen(false)}
                className="p-1 rounded-lg hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 border-b border-border">
              <input
                type="text"
                value={copySearch}
                onChange={(e) => setCopySearch(e.target.value)}
                placeholder="Search existing B2C products..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-border bg-background"
              />
            </div>
            <div className="overflow-y-auto p-3 space-y-2 flex-1">
              {filteredStoreProducts.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">
                  No matching B2C products found.
                </p>
              ) : (
                filteredStoreProducts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyCopyFromStore(p)}
                    className="w-full text-left p-2.5 rounded-xl border border-border hover:bg-muted/40 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-muted overflow-hidden border border-border shrink-0">
                        {p.imageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{p.name}</p>
                        <p className="text-[11px] text-muted-foreground font-mono">
                          {p.sku} · {p.category} · Retail {formatCurrency(Number(p.sellingPrice))}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-primary shrink-0">Copy</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
