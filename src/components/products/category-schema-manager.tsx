"use client";

import { useState } from "react";
import { AttributeDataType } from "@prisma/client";
import {
  Plus,
  Trash2,
  Save,
  Sparkles,
  Layers,
  Loader2,
  CheckCircle2,
  Lock,
} from "lucide-react";
import {
  createPimCategoryAction,
  getCategoryAttributesAction,
  saveCategoryAttributeSchemaAction,
  seedToyCategorySchemasAction,
} from "@/actions/pim-category.actions";
import { toast } from "sonner";

interface CategoryRow {
  id: string;
  code: string | null;
  name: string;
  slug: string;
  parentId: string | null;
  schemaVersion: number;
  _count: { products: number; attributeDefinitions: number };
}

interface AttributeDraft {
  code: string;
  name: string;
  label: string;
  dataType: AttributeDataType;
  isRequired: boolean;
  unit: string;
  allowedValuesText: string;
  isFilterable: boolean;
  isSearchable: boolean;
  isVisibleOnStorefront: boolean;
  displayOrder: number;
  inheritedFromCategoryName?: string;
}

const DATA_TYPES: AttributeDataType[] = [
  "TEXT",
  "NUMBER",
  "DECIMAL",
  "BOOLEAN",
  "DATE",
  "DROPDOWN",
  "MULTI_SELECT",
  "MEASUREMENT",
  "URL",
  "DOCUMENT",
];

export function CategorySchemaManager({
  initialCategories,
  initialCategoryId,
  initialAttributes,
}: {
  initialCategories: CategoryRow[];
  initialCategoryId: string;
  initialAttributes: AttributeDraft[];
}) {
  const [categories, setCategories] = useState<CategoryRow[]>(initialCategories);
  const [selectedId, setSelectedId] = useState<string>(initialCategoryId);
  const [attributes, setAttributes] = useState<AttributeDraft[]>(initialAttributes);
  const [loadingAttrs, setLoadingAttrs] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // New category form
  const [newName, setNewName] = useState("");
  const [newCode, setNewCode] = useState("");
  const [newParentId, setNewParentId] = useState("");

  const selectCategory = async (catId: string) => {
    setSelectedId(catId);
    setLoadingAttrs(true);
    try {
      const res = await getCategoryAttributesAction(catId);
      if (res.success && res.data) {
        setAttributes(
          res.data.map((a) => ({
            code: a.code,
            name: a.name,
            label: a.label,
            dataType: a.dataType,
            isRequired: a.isRequired,
            unit: a.unit || "",
            allowedValuesText: (a.allowedValues || []).join(", "),
            isFilterable: a.isFilterable,
            isSearchable: a.isSearchable,
            isVisibleOnStorefront: a.isVisibleOnStorefront,
            displayOrder: a.displayOrder,
            inheritedFromCategoryName: a.inheritedFromCategoryName,
          }))
        );
      }
    } finally {
      setLoadingAttrs(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await createPimCategoryAction({
      name: newName,
      code: newCode || undefined,
      parentId: newParentId || null,
    });
    if (!res.success || !res.data) {
      toast.error(res.error || "Failed to create category.");
      return;
    }
    toast.success(`Category "${res.data.name}" created.`);
    setNewName("");
    setNewCode("");
    setNewParentId("");
    window.location.reload();
  };

  const handleAddAttribute = () => {
    setAttributes((prev) => [
      ...prev,
      {
        code: `attr_${prev.length + 1}`,
        name: "New Attribute",
        label: "New Attribute",
        dataType: "TEXT",
        isRequired: false,
        unit: "",
        allowedValuesText: "",
        isFilterable: false,
        isSearchable: false,
        isVisibleOnStorefront: true,
        displayOrder: prev.length + 1,
      },
    ]);
  };

  const handleSaveSchema = async () => {
    if (!selectedId) return;
    setSaving(true);
    try {
      const ownOnly = attributes.filter((a) => !a.inheritedFromCategoryName);
      const res = await saveCategoryAttributeSchemaAction(
        selectedId,
        ownOnly.map((a, idx) => ({
          code: a.code,
          name: a.name,
          label: a.label,
          dataType: a.dataType,
          isRequired: a.isRequired,
          unit: a.unit || null,
          allowedValues:
            a.dataType === "DROPDOWN" || a.dataType === "MULTI_SELECT"
              ? a.allowedValuesText
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
              : null,
          isFilterable: a.isFilterable,
          isSearchable: a.isSearchable,
          isVisibleOnStorefront: a.isVisibleOnStorefront,
          displayOrder: idx + 1,
        }))
      );
      if (!res.success) {
        toast.error(res.error || "Failed to save schema.");
        return;
      }
      toast.success("Category attribute schema saved & versioned.");
      await selectCategory(selectedId);
    } finally {
      setSaving(false);
    }
  };

  const handleSeedToys = async () => {
    setSeeding(true);
    try {
      const res = await seedToyCategorySchemasAction();
      if (!res.success) {
        toast.error(res.error || "Failed to seed toy schemas.");
      } else {
        toast.success("10 Toy Category Attribute Schemas seeded!");
        window.location.reload();
      }
    } finally {
      setSeeding(false);
    }
  };

  const selectedCat = categories.find((c) => c.id === selectedId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#EAE4DC]">
        <div>
          <h1 className="font-heading text-xl font-bold text-[#202321] flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#B38B45]" />
            PIM Category &amp; Dynamic Attribute Engine
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure hierarchical categories, reusable attribute schemas, inheritance, and Excel dropdowns.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSeedToys}
          disabled={seeding}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#202321] text-white text-xs font-semibold hover:bg-black disabled:opacity-50"
        >
          {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#D4AF37]" />}
          <span>Seed 10 Toy Category Schemas</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Category Tree & Create */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-[#EAE4DC] space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Categories ({categories.length})
            </h2>
            <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs transition-colors flex items-center justify-between ${
                    selectedId === cat.id
                      ? "bg-[#FAF6EE] border-[#B38B45] text-[#202321] font-semibold"
                      : "bg-white border-[#EAE4DC] text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div>
                    <p>{cat.parentId ? `↳ ${cat.name}` : cat.name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {cat.code || cat.slug} · v{cat.schemaVersion}
                    </p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {cat._count.attributeDefinitions} attrs
                  </span>
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateCategory}
            className="bg-white p-4 rounded-2xl border border-[#EAE4DC] space-y-3 text-xs"
          >
            <h3 className="font-bold uppercase tracking-wider text-slate-500">
              Add Category / Subcategory
            </h3>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Category Name (e.g. RC Cars)"
              className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            />
            <input
              type="text"
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toUpperCase())}
              placeholder="Code (e.g. RC_CARS)"
              className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5] font-mono"
            />
            <select
              value={newParentId}
              onChange={(e) => setNewParentId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            >
              <option value="">Top-Level Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  Parent: {c.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#202321] text-white font-semibold hover:bg-black"
            >
              Create Category
            </button>
          </form>
        </div>

        {/* Right: Attribute Schema Editor */}
        <div className="lg:col-span-8 bg-white p-5 rounded-2xl border border-[#EAE4DC] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EAE4DC]">
            <div>
              <h2 className="font-heading text-base font-bold text-[#202321]">
                {selectedCat ? `${selectedCat.name} — Attribute Schema (v${selectedCat.schemaVersion})` : "Select a Category"}
              </h2>
              <p className="text-[11px] text-slate-500">
                Inherited parent attributes appear locked; add category-specific attributes below.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddAttribute}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#EAE4DC] text-xs font-semibold hover:bg-slate-50"
              >
                <Plus className="w-3.5 h-3.5" /> Add Field
              </button>
              <button
                type="button"
                onClick={handleSaveSchema}
                disabled={saving || !selectedId}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#202321] text-white text-xs font-semibold hover:bg-black disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-[#D4AF37]" />}
                <span>Save Schema</span>
              </button>
            </div>
          </div>

          {loadingAttrs ? (
            <div className="py-12 text-center text-xs text-slate-500">Loading attribute definitions...</div>
          ) : attributes.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No attributes defined for this category yet. Click &ldquo;Add Field&rdquo; or seed defaults.
            </div>
          ) : (
            <div className="space-y-3">
              {attributes.map((attr, idx) => {
                const isInherited = Boolean(attr.inheritedFromCategoryName);
                return (
                  <div
                    key={`${attr.code}-${idx}`}
                    className={`p-3.5 rounded-xl border text-xs space-y-2.5 ${
                      isInherited ? "bg-slate-50 border-slate-200" : "bg-[#FAF8F5] border-[#EAE4DC]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-white border border-[#EAE4DC]">
                          #{idx + 1}
                        </span>
                        {isInherited && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-slate-600 bg-slate-200 px-2 py-0.5 rounded-full">
                            <Lock className="w-3 h-3" /> Inherited from {attr.inheritedFromCategoryName}
                          </span>
                        )}
                      </div>
                      {!isInherited && (
                        <button
                          type="button"
                          onClick={() => setAttributes((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-red-600 hover:text-red-800 p-1"
                          aria-label="Remove attribute"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        disabled={isInherited}
                        value={attr.code}
                        onChange={(e) => {
                          const next = [...attributes];
                          next[idx].code = e.target.value;
                          setAttributes(next);
                        }}
                        placeholder="code (e.g. rc_range_m)"
                        className="px-2.5 py-1.5 rounded border border-[#EAE4DC] bg-white font-mono"
                      />
                      <input
                        type="text"
                        disabled={isInherited}
                        value={attr.label}
                        onChange={(e) => {
                          const next = [...attributes];
                          next[idx].label = e.target.value;
                          next[idx].name = e.target.value;
                          setAttributes(next);
                        }}
                        placeholder="Display Label"
                        className="px-2.5 py-1.5 rounded border border-[#EAE4DC] bg-white"
                      />
                      <select
                        disabled={isInherited}
                        value={attr.dataType}
                        onChange={(e) => {
                          const next = [...attributes];
                          next[idx].dataType = e.target.value as AttributeDataType;
                          setAttributes(next);
                        }}
                        className="px-2.5 py-1.5 rounded border border-[#EAE4DC] bg-white"
                      >
                        {DATA_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        disabled={isInherited}
                        value={attr.unit}
                        onChange={(e) => {
                          const next = [...attributes];
                          next[idx].unit = e.target.value;
                          setAttributes(next);
                        }}
                        placeholder="Unit (cm, kg, m)"
                        className="px-2.5 py-1.5 rounded border border-[#EAE4DC] bg-white"
                      />
                    </div>

                    {(attr.dataType === "DROPDOWN" || attr.dataType === "MULTI_SELECT") && (
                      <input
                        type="text"
                        disabled={isInherited}
                        value={attr.allowedValuesText}
                        onChange={(e) => {
                          const next = [...attributes];
                          next[idx].allowedValuesText = e.target.value;
                          setAttributes(next);
                        }}
                        placeholder="Comma-separated allowed values (e.g. 2.4 GHz, Infrared)"
                        className="w-full px-2.5 py-1.5 rounded border border-[#EAE4DC] bg-white"
                      />
                    )}

                    <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-slate-600">
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          disabled={isInherited}
                          checked={attr.isRequired}
                          onChange={(e) => {
                            const next = [...attributes];
                            next[idx].isRequired = e.target.checked;
                            setAttributes(next);
                          }}
                        />
                        Required
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          disabled={isInherited}
                          checked={attr.isFilterable}
                          onChange={(e) => {
                            const next = [...attributes];
                            next[idx].isFilterable = e.target.checked;
                            setAttributes(next);
                          }}
                        />
                        Storefront Filterable
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          disabled={isInherited}
                          checked={attr.isSearchable}
                          onChange={(e) => {
                            const next = [...attributes];
                            next[idx].isSearchable = e.target.checked;
                            setAttributes(next);
                          }}
                        />
                        Searchable
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          disabled={isInherited}
                          checked={attr.isVisibleOnStorefront}
                          onChange={(e) => {
                            const next = [...attributes];
                            next[idx].isVisibleOnStorefront = e.target.checked;
                            setAttributes(next);
                          }}
                        />
                        Visible on PDP
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
