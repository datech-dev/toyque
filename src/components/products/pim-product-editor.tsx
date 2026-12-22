"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ChannelPublicationStatus,
  ComplianceVerificationStatus,
  GenderSuitability,
  ListingChannel,
  PimMediaType,
  PimProductStatus,
  PimProductType,
  PimShippingClass,
} from "@prisma/client";
import {
  Save,
  Loader2,
  Plus,
  Trash2,
  Package,
  Sliders,
  Image as ImageIcon,
  Layers,
  IndianRupee,
  Warehouse,
  ShieldCheck,
  Truck,
  Globe,
  Copy,
  Archive,
  Upload,
  FileText,
  Film,
  Star,
  ArrowUp,
  ArrowDown,
  GripVertical,
} from "lucide-react";
import {
  archivePimProductAction,
  duplicatePimProductAction,
  savePimProductAction,
} from "@/actions/pim-product.actions";
import { getCategoryAttributesAction } from "@/actions/pim-category.actions";
import type { EffectiveAttributeDef } from "@/services/pim-category.service";
import { toast } from "sonner";

interface CategoryOption {
  id: string;
  name: string;
  code?: string | null;
  parentId?: string | null;
}

interface PimProductEditorProps {
  categories: CategoryOption[];
  initialProduct?: any;
  canViewFinancials?: boolean;
  returnTo?: string;
}

const TABS = [
  { id: "basic", label: "1. Basic Info", icon: Package },
  { id: "specs", label: "2. Specs & Attributes", icon: Sliders },
  { id: "media", label: "3. Media", icon: ImageIcon },
  { id: "variants", label: "4. Variants & SKUs", icon: Layers },
  { id: "pricing", label: "5. Pricing & Margin", icon: IndianRupee },
  { id: "inventory", label: "6. Inventory", icon: Warehouse },
  { id: "compliance", label: "7. Compliance", icon: ShieldCheck },
  { id: "shipping", label: "8. Shipping", icon: Truck },
  { id: "channels", label: "9. SEO & Channels", icon: Globe },
] as const;

const CHANNELS: ListingChannel[] = [
  "WEBSITE_DIRECT",
  "AMAZON_INDIA",
  "FLIPKART",
  "MEESHO",
  "INSTAGRAM",
];

const MEDIA_TYPES: PimMediaType[] = [
  "MAIN",
  "ADDITIONAL",
  "FRONT",
  "BACK",
  "SIDE",
  "TOP",
  "LIFESTYLE",
  "PACKAGING",
  "SIZE_COMPARISON",
  "VIDEO",
  "MANUAL",
];

export function PimProductEditor({
  categories,
  initialProduct,
  canViewFinancials = true,
  returnTo = "/products",
}: PimProductEditorProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]["id"]>("basic");
  const [saving, setSaving] = useState(false);

  // Basic Info
  const [name, setName] = useState(initialProduct?.name || "");
  const [productCode, setProductCode] = useState(initialProduct?.productCode || "");
  const [parentSku, setParentSku] = useState(initialProduct?.parentSku || "");
  const [categoryId, setCategoryId] = useState(
    initialProduct?.categoryId || categories[0]?.id || ""
  );
  const [subcategoryId, setSubcategoryId] = useState(initialProduct?.subcategoryId || "");
  const [manufacturer, setManufacturer] = useState(initialProduct?.manufacturer || "");
  const [modelNumber, setModelNumber] = useState(initialProduct?.modelNumber || "");
  const [productType, setProductType] = useState<PimProductType>(
    initialProduct?.productType || "SIMPLE"
  );
  const [shortDescription, setShortDescription] = useState(
    initialProduct?.shortDescription || ""
  );
  const [description, setDescription] = useState(initialProduct?.description || "");
  const [highlightsText, setHighlightsText] = useState(
    (initialProduct?.highlights || []).join("\n")
  );
  const [targetAgeGroup, setTargetAgeGroup] = useState(
    initialProduct?.targetAgeGroup || "3-5 Years"
  );
  const [genderSuitability, setGenderSuitability] = useState<GenderSuitability>(
    initialProduct?.genderSuitability || "UNISEX"
  );
  const [status, setStatus] = useState<PimProductStatus>(
    initialProduct?.status || "DRAFT"
  );
  const [isStem, setIsStem] = useState(Boolean(initialProduct?.isStem));

  // Physical & Dynamic Specs
  const [lengthCm, setLengthCm] = useState(initialProduct?.lengthCm ? String(initialProduct.lengthCm) : "");
  const [widthCm, setWidthCm] = useState(initialProduct?.widthCm ? String(initialProduct.widthCm) : "");
  const [heightCm, setHeightCm] = useState(initialProduct?.heightCm ? String(initialProduct.heightCm) : "");
  const [netWeightGrams, setNetWeightGrams] = useState(
    initialProduct?.netWeightGrams ? String(initialProduct.netWeightGrams) : ""
  );
  const [material, setMaterial] = useState(initialProduct?.material || "");
  const [color, setColor] = useState(initialProduct?.color || "");
  const [finish, setFinish] = useState(initialProduct?.finish || "");
  const [assemblyRequirement, setAssemblyRequirement] = useState(
    initialProduct?.assemblyRequirement || "NONE"
  );
  const [pieceCount, setPieceCount] = useState(
    initialProduct?.pieceCount ? String(initialProduct.pieceCount) : ""
  );
  const [boxContentsText, setBoxContentsText] = useState(
    (initialProduct?.boxContents || []).join("\n")
  );
  const [warrantySummary, setWarrantySummary] = useState(
    initialProduct?.warrantySummary || ""
  );

  // Dynamic Category Attributes
  const [categoryAttrs, setCategoryAttrs] = useState<EffectiveAttributeDef[]>([]);
  const [dynamicValues, setDynamicValues] = useState<Record<string, any>>(
    (initialProduct?.dynamicAttributes as Record<string, any>) || {}
  );

  useEffect(() => {
    const targetCat = subcategoryId || categoryId;
    if (!targetCat) return;
    getCategoryAttributesAction(targetCat).then((res) => {
      if (res.success && res.data) {
        setCategoryAttrs(res.data);
      }
    });
  }, [categoryId, subcategoryId]);

  // Variants
  const [variants, setVariants] = useState<any[]>(
    initialProduct?.variants?.length > 0
      ? initialProduct.variants.map((v: any) => ({
          id: v.id,
          sku: v.sku,
          variantName: v.variantName,
          color: v.color || "",
          sizeOrStyle: v.sizeOrStyle || "",
          packCount: v.packCount || 1,
          barcode: v.barcode || "",
          mrp: v.mrp ? Number(v.mrp) : 0,
          sellingPrice: Number(v.sellingPrice),
          bulkPrice: v.bulkPrice ? Number(v.bulkPrice) : 0,
          bulkMoq: v.bulkMoq ?? 10,
          promotionalPrice: v.promotionalPrice ? Number(v.promotionalPrice) : 0,
          costPrice: Number(v.costPrice),
          packagingCost: Number(v.packagingCost || 0),
          shippingCost: Number(v.shippingCost || 0),
          availableQuantity: v.availableQuantity,
          reorderThreshold: v.reorderThreshold ?? 5,
          warehouseName: v.warehouseName || "Main Warehouse",
          binRackLocation: v.binRackLocation || "",
          batchNumber: v.batchNumber || "",
          isActive: v.isActive !== false,
        }))
      : [
          {
            sku: "",
            variantName: "Standard",
            color: "",
            sizeOrStyle: "",
            packCount: 1,
            barcode: "",
            mrp: 0,
            sellingPrice: 0,
            bulkPrice: 0,
            bulkMoq: 10,
            promotionalPrice: 0,
            costPrice: 0,
            packagingCost: 0,
            shippingCost: 0,
            availableQuantity: 0,
            reorderThreshold: 5,
            warehouseName: "Main Warehouse",
            binRackLocation: "",
            batchNumber: "",
            isActive: true,
          },
        ]
  );

  // Media
  const [media, setMedia] = useState<
    Array<{ mediaType: PimMediaType; url: string; altText: string; sortOrder: number; isPrimary: boolean }>
  >(
    initialProduct?.media?.length > 0
      ? initialProduct.media.map((m: any) => ({
          mediaType: m.mediaType,
          url: m.url,
          altText: m.altText || "",
          sortOrder: m.sortOrder,
          isPrimary: m.isPrimary,
        }))
      : initialProduct?.images?.map((img: any, idx: number) => ({
          mediaType: idx === 0 ? "MAIN" : "ADDITIONAL",
          url: img.imageUrl,
          altText: img.altText || "",
          sortOrder: idx,
          isPrimary: img.isPrimary,
        })) || []
  );

  // Tax
  const [hsnCode, setHsnCode] = useState(initialProduct?.hsnCode || "95030090");
  const [gstRate, setGstRate] = useState(String(initialProduct?.gstRate ?? 12));
  const [gstIncluded, setGstIncluded] = useState(Boolean(initialProduct?.gstIncluded));

  // Compliance
  const [bisApplicable, setBisApplicable] = useState(
    Boolean(initialProduct?.compliance?.bisApplicable)
  );
  const [bisLicenceRef, setBisLicenceRef] = useState(
    initialProduct?.compliance?.bisLicenceRef || ""
  );
  const [verificationStatus, setVerificationStatus] =
    useState<ComplianceVerificationStatus>(
      initialProduct?.compliance?.verificationStatus || "UNVERIFIED"
    );
  const [manufacturerImporter, setManufacturerImporter] = useState(
    initialProduct?.compliance?.manufacturerImporter || ""
  );
  const [ageWarning, setAgeWarning] = useState(
    initialProduct?.compliance?.ageWarning || ""
  );
  const [chokingHazard, setChokingHazard] = useState(
    Boolean(initialProduct?.compliance?.chokingHazard)
  );
  const [smallPartsWarning, setSmallPartsWarning] = useState(
    Boolean(initialProduct?.compliance?.smallPartsWarning)
  );
  const [complianceDocUrl, setComplianceDocUrl] = useState(
    initialProduct?.compliance?.documentUrls?.[0] || ""
  );

  // Shipping
  const [pkgLength, setPkgLength] = useState(
    initialProduct?.shippingProfile?.packageLengthCm
      ? String(initialProduct.shippingProfile.packageLengthCm)
      : ""
  );
  const [pkgWidth, setPkgWidth] = useState(
    initialProduct?.shippingProfile?.packageWidthCm
      ? String(initialProduct.shippingProfile.packageWidthCm)
      : ""
  );
  const [pkgHeight, setPkgHeight] = useState(
    initialProduct?.shippingProfile?.packageHeightCm
      ? String(initialProduct.shippingProfile.packageHeightCm)
      : ""
  );
  const [actualWeight, setActualWeight] = useState(
    initialProduct?.shippingProfile?.actualWeightGrams
      ? String(initialProduct.shippingProfile.actualWeightGrams)
      : ""
  );
  const [shippingClass, setShippingClass] = useState<PimShippingClass>(
    initialProduct?.shippingProfile?.shippingClass || "STANDARD"
  );
  const [isFragile, setIsFragile] = useState(
    Boolean(initialProduct?.shippingProfile?.isFragile)
  );
  const [dispatchSlaHours, setDispatchSlaHours] = useState(
    String(initialProduct?.shippingProfile?.dispatchSlaHours ?? 24)
  );
  const [returnWindowDays, setReturnWindowDays] = useState(
    String(initialProduct?.shippingProfile?.returnWindowDays ?? 7)
  );

  // SEO & Channels
  const [seoTitle, setSeoTitle] = useState(initialProduct?.seo?.seoTitle || "");
  const [metaDescription, setMetaDescription] = useState(
    initialProduct?.seo?.metaDescription || ""
  );
  const [primaryKeyword, setPrimaryKeyword] = useState(
    initialProduct?.seo?.primaryKeyword || ""
  );
  const [tagsText, setTagsText] = useState(
    (initialProduct?.seo?.tags || []).join(", ")
  );
  const [channelListings, setChannelListings] = useState<
    Record<
      ListingChannel,
      {
        externalListingId: string;
        titleOverride: string;
        priceOverride: string;
        publicationStatus: ChannelPublicationStatus;
      }
    >
  >(() => {
    const map: any = {};
    for (const ch of CHANNELS) {
      const existing = initialProduct?.channelListings?.find((c: any) => c.channel === ch);
      map[ch] = {
        externalListingId: existing?.externalListingId || "",
        titleOverride: existing?.titleOverride || "",
        priceOverride: existing?.priceOverride ? String(existing.priceOverride) : "",
        publicationStatus: existing?.publicationStatus || "DRAFT",
      };
    }
    return map;
  });

  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [draggedMediaIdx, setDraggedMediaIdx] = useState<number | null>(null);
  const mediaFileInputRef = useRef<HTMLInputElement>(null);

  const moveMediaItem = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= media.length) return;
    setMedia((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next.map((item, idx) => ({ ...item, sortOrder: idx }));
    });
  };

  const inferMediaType = (mimeType: string, index: number): PimMediaType => {
    if (mimeType === "application/pdf") return "MANUAL";
    if (mimeType.startsWith("video/")) return "VIDEO";
    return index === 0 ? "MAIN" : "ADDITIONAL";
  };

  const handleMediaFilesUpload = async (files: FileList | null, targetIndex?: number) => {
    if (!files || files.length === 0) return;
    setUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append("folder", "products");
      for (let i = 0; i < files.length; i++) {
        formData.append("file", files[i]);
      }

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "File upload failed.");
        return;
      }

      const uploaded = (data.files || []) as Array<{
        url: string;
        filename: string;
        mimeType: string;
      }>;

      if (typeof targetIndex === "number" && uploaded[0]) {
        const f = uploaded[0];
        setMedia((prev) =>
          prev.map((item, idx) =>
            idx === targetIndex
              ? {
                  ...item,
                  url: f.url,
                  altText: item.altText || name || f.filename,
                  mediaType:
                    f.mimeType === "application/pdf"
                      ? "MANUAL"
                      : f.mimeType.startsWith("video/")
                        ? "VIDEO"
                        : item.mediaType,
                }
              : item
          )
        );
      } else {
        setMedia((prev) => {
          const baseIdx = prev.length;
          const newItems = uploaded.map((f, i) => ({
            mediaType: inferMediaType(f.mimeType, baseIdx + i),
            url: f.url,
            altText: name || f.filename,
            sortOrder: baseIdx + i,
            isPrimary: baseIdx === 0 && i === 0 && f.mimeType.startsWith("image/"),
          }));
          return [...prev, ...newItems];
        });
      }

      toast.success(`${uploaded.length} file(s) uploaded to server.`);
    } catch {
      toast.error("Network error while uploading files.");
    } finally {
      setUploadingMedia(false);
      if (mediaFileInputRef.current) {
        mediaFileInputRef.current.value = "";
      }
    }
  };

  const volumetricWeightGrams =
    Number(pkgLength) > 0 && Number(pkgWidth) > 0 && Number(pkgHeight) > 0
      ? Math.round(((Number(pkgLength) * Number(pkgWidth) * Number(pkgHeight)) / 5000) * 1000)
      : 0;

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await savePimProductAction({
        id: initialProduct?.id,
        productCode: productCode || null,
        parentSku: parentSku || null,
        name,
        categoryId,
        subcategoryId: subcategoryId || null,
        manufacturer,
        modelNumber,
        productType,
        shortDescription,
        description,
        highlights: highlightsText
          .split("\n")
          .map((s: string) => s.trim())
          .filter(Boolean),
        targetAgeGroup,
        genderSuitability,
        status,
        isStem,
        lengthCm: lengthCm ? Number(lengthCm) : null,
        widthCm: widthCm ? Number(widthCm) : null,
        heightCm: heightCm ? Number(heightCm) : null,
        netWeightGrams: netWeightGrams ? Number(netWeightGrams) : null,
        material,
        color,
        finish,
        assemblyRequirement,
        pieceCount: pieceCount ? Number(pieceCount) : null,
        boxContents: boxContentsText
          .split("\n")
          .map((s: string) => s.trim())
          .filter(Boolean),
        warrantySummary,
        hsnCode,
        gstRate: Number(gstRate) || 12,
        gstIncluded,
        dynamicAttributes: dynamicValues,
        variants: variants.map((v) => ({
          ...v,
          mrp: v.mrp ? Number(v.mrp) : null,
          sellingPrice: Number(v.sellingPrice),
          bulkPrice: v.bulkPrice && Number(v.bulkPrice) > 0 ? Number(v.bulkPrice) : null,
          bulkMoq: v.bulkMoq && Number(v.bulkMoq) > 0 ? Math.floor(Number(v.bulkMoq)) : 10,
          promotionalPrice: v.promotionalPrice ? Number(v.promotionalPrice) : null,
          costPrice: Number(v.costPrice),
          packagingCost: Number(v.packagingCost || 0),
          shippingCost: Number(v.shippingCost || 0),
          availableQuantity: Number(v.availableQuantity),
          reorderThreshold: Number(v.reorderThreshold ?? 5),
        })),
        media: media.map((m, idx) => ({ ...m, sortOrder: idx })),
        compliance: {
          bisApplicable,
          bisLicenceRef,
          verificationStatus,
          manufacturerImporter,
          ageWarning,
          chokingHazard,
          smallPartsWarning,
          documentUrls: complianceDocUrl ? [complianceDocUrl] : [],
        },
        shipping: {
          packageLengthCm: pkgLength ? Number(pkgLength) : null,
          packageWidthCm: pkgWidth ? Number(pkgWidth) : null,
          packageHeightCm: pkgHeight ? Number(pkgHeight) : null,
          actualWeightGrams: actualWeight ? Number(actualWeight) : null,
          shippingClass,
          isFragile,
          dispatchSlaHours: Number(dispatchSlaHours) || 24,
          returnWindowDays: Number(returnWindowDays) || 7,
        },
        seo: {
          seoTitle,
          metaDescription,
          primaryKeyword,
          tags: tagsText
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean),
        },
        channelListings: CHANNELS.map((ch) => ({
          channel: ch,
          externalListingId: channelListings[ch].externalListingId || null,
          titleOverride: channelListings[ch].titleOverride || null,
          priceOverride: channelListings[ch].priceOverride
            ? Number(channelListings[ch].priceOverride)
            : null,
          publicationStatus: channelListings[ch].publicationStatus,
        })),
      });

      if (!res.success || !res.data) {
        toast.error(res.error || "Failed to save product.");
        return;
      }

      const detailQuery =
        returnTo && returnTo !== "/products"
          ? `?returnTo=${encodeURIComponent(returnTo)}`
          : "";
      toast.success(`Product "${res.data.name}" saved!`);
      router.push(`/products/${res.data.id}${detailQuery}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sticky Header */}
      <div className="bg-white p-4 rounded-2xl border border-[#EAE4DC] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-bold text-[#202321]">
            {initialProduct ? `Edit PIM Product: ${initialProduct.name}` : "Create New PIM Product"}
          </h1>
          <p className="text-xs text-slate-500">
            Centralized Toyque Product Master · Single Source of Truth across 5 Channels
          </p>
        </div>
        <div className="flex items-center gap-2">
          {initialProduct?.id && (
            <>
              <button
                type="button"
                onClick={async () => {
                  const res = await duplicatePimProductAction(initialProduct.id);
                  if (res.success && res.data) {
                    const editQuery =
                      returnTo && returnTo !== "/products"
                        ? `?returnTo=${encodeURIComponent(returnTo)}`
                        : "";
                    toast.success("Product duplicated as Draft.");
                    router.push(`/products/${res.data.id}/edit${editQuery}`);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#EAE4DC] text-xs font-semibold hover:bg-slate-50"
              >
                <Copy className="w-3.5 h-3.5" /> Duplicate
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await archivePimProductAction(initialProduct.id);
                  if (res.success) {
                    const safeArchiveTarget =
                      returnTo && returnTo.startsWith("/products") && !returnTo.startsWith("//")
                        ? returnTo
                        : "/products";
                    toast.success("Product archived.");
                    router.push(safeArchiveTarget);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50"
              >
                <Archive className="w-3.5 h-3.5" /> Archive
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#202321] text-white text-xs font-bold uppercase tracking-wider hover:bg-black disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 text-[#D4AF37]" />}
            <span>Save Product</span>
          </button>
        </div>
      </div>

      {/* 9-Tab Navigation */}
      <div className="flex flex-wrap gap-1.5 bg-white p-2 rounded-2xl border border-[#EAE4DC]">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#202321] text-white"
                  : "text-slate-600 hover:bg-[#FAF8F5] hover:text-[#202321]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Panel */}
      <div className="bg-white p-6 rounded-2xl border border-[#EAE4DC] space-y-5 text-xs">
        {activeTab === "basic" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">Product Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                placeholder="e.g. Stunt Drift RC Car 2.4GHz"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Parent SKU</label>
              <input
                type="text"
                value={parentSku}
                onChange={(e) => setParentSku(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5] font-mono"
                placeholder="e.g. TQ-RC-001"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Category *</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
              >
                {categories
                  .filter((c) => !c.parentId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Subcategory (Optional)</label>
              <select
                value={subcategoryId}
                onChange={(e) => setSubcategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
              >
                <option value="">None</option>
                {categories
                  .filter((c) => c.parentId === categoryId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Manufacturer / Model No.</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={manufacturer}
                  onChange={(e) => setManufacturer(e.target.value)}
                  placeholder="Manufacturer"
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                />
                <input
                  type="text"
                  value={modelNumber}
                  onChange={(e) => setModelNumber(e.target.value)}
                  placeholder="Model #"
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Product Type &amp; Status</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={productType}
                  onChange={(e) => setProductType(e.target.value as PimProductType)}
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                >
                  <option value="SIMPLE">Simple</option>
                  <option value="VARIANT_PARENT">Variant Parent</option>
                  <option value="BUNDLE">Bundle</option>
                  <option value="KIT">Kit</option>
                </select>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PimProductStatus)}
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PENDING_APPROVAL">Pending Approval</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Age Group &amp; Gender</label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={targetAgeGroup}
                  onChange={(e) => setTargetAgeGroup(e.target.value)}
                  className="px-2 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                >
                  <option value="0-2 Years">0-2 Years</option>
                  <option value="3-5 Years">3-5 Years</option>
                  <option value="6-8 Years">6-8 Years</option>
                  <option value="9+ Years">9+ Years</option>
                  <option value="All Ages">All Ages</option>
                </select>
                <select
                  value={genderSuitability}
                  onChange={(e) => setGenderSuitability(e.target.value as GenderSuitability)}
                  className="px-2 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                >
                  <option value="UNISEX">Unisex</option>
                  <option value="BOYS">Boys</option>
                  <option value="GIRLS">Girls</option>
                  <option value="NEUTRAL">Neutral</option>
                </select>
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="inline-flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={isStem}
                  onChange={(e) => setIsStem(e.target.checked)}
                />
                <span>Mark as STEM / Educational Certified Toy</span>
              </label>
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold mb-1">Short Description</label>
              <input
                type="text"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold mb-1">Long Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold mb-1">Key Highlights (one per line)</label>
              <textarea
                rows={3}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                placeholder="Non-toxic ABS plastic&#10;360-degree stunt rotation&#10;USB rechargeable battery included"
                className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
              />
            </div>
          </div>
        )}

        {activeTab === "specs" && (
          <div className="space-y-6">
            <div>
              <h3 className="font-bold uppercase tracking-wider text-slate-500 mb-3">
                Physical Specifications
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <input
                  type="number"
                  step="0.1"
                  value={lengthCm}
                  onChange={(e) => setLengthCm(e.target.value)}
                  placeholder="Length (cm)"
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                />
                <input
                  type="number"
                  step="0.1"
                  value={widthCm}
                  onChange={(e) => setWidthCm(e.target.value)}
                  placeholder="Width (cm)"
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                />
                <input
                  type="number"
                  step="0.1"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  placeholder="Height (cm)"
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                />
                <input
                  type="number"
                  step="1"
                  value={netWeightGrams}
                  onChange={(e) => setNetWeightGrams(e.target.value)}
                  placeholder="Net Weight (g)"
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                />
                <input
                  type="text"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  placeholder="Material (e.g. Beechwood)"
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                />
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="Primary Colour"
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                />
                <input
                  type="text"
                  value={finish}
                  onChange={(e) => setFinish(e.target.value)}
                  placeholder="Finish (Matte / Gloss)"
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                />
                <input
                  type="number"
                  value={pieceCount}
                  onChange={(e) => setPieceCount(e.target.value)}
                  placeholder="Piece Count"
                  className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[#EAE4DC]">
              <h3 className="font-bold uppercase tracking-wider text-slate-500 mb-3">
                Category-Specific Dynamic Attributes ({categoryAttrs.length})
              </h3>
              {categoryAttrs.length === 0 ? (
                <p className="text-slate-500">
                  No dynamic attributes configured for this category yet. Configure them under Products → Categories.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {categoryAttrs.map((attr) => (
                    <div key={attr.code}>
                      <label className="block font-semibold mb-1">
                        {attr.label} {attr.unit ? `(${attr.unit})` : ""} {attr.isRequired ? "*" : ""}
                      </label>
                      {attr.dataType === "DROPDOWN" && attr.allowedValues ? (
                        <select
                          value={String(dynamicValues[attr.code] || "")}
                          onChange={(e) =>
                            setDynamicValues((prev) => ({ ...prev, [attr.code]: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                        >
                          <option value="">Select {attr.label}</option>
                          {attr.allowedValues.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : attr.dataType === "BOOLEAN" ? (
                        <label className="inline-flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={Boolean(dynamicValues[attr.code])}
                            onChange={(e) =>
                              setDynamicValues((prev) => ({ ...prev, [attr.code]: e.target.checked }))
                            }
                          />
                          <span>Yes</span>
                        </label>
                      ) : (
                        <input
                          type={
                            attr.dataType === "NUMBER" || attr.dataType === "DECIMAL"
                              ? "number"
                              : "text"
                          }
                          value={
                            Array.isArray(dynamicValues[attr.code])
                              ? dynamicValues[attr.code].join(", ")
                              : String(dynamicValues[attr.code] ?? "")
                          }
                          onChange={(e) =>
                            setDynamicValues((prev) => ({ ...prev, [attr.code]: e.target.value }))
                          }
                          placeholder={
                            attr.dataType === "MULTI_SELECT" && attr.allowedValues
                              ? `Comma-separated: ${attr.allowedValues.join(", ")}`
                              : attr.label
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#EAE4DC]">
              <div>
                <label className="block font-semibold mb-1">What&apos;s in the Box (one item per line)</label>
                <textarea
                  rows={3}
                  value={boxContentsText}
                  onChange={(e) => setBoxContentsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                />
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block font-semibold mb-1">Assembly Requirement</label>
                  <select
                    value={assemblyRequirement}
                    onChange={(e) => setAssemblyRequirement(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                  >
                    <option value="NONE">No Assembly Required</option>
                    <option value="SIMPLE">Simple Snap-Together</option>
                    <option value="ADULT_REQUIRED">Adult Assembly Required</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Warranty Summary</label>
                  <input
                    type="text"
                    value={warrantySummary}
                    onChange={(e) => setWarrantySummary(e.target.value)}
                    placeholder="e.g. 6 Months Manufacturer Warranty"
                    className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "media" && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div>
                <h3 className="font-bold uppercase tracking-wider text-slate-500">
                  Product Media (Images, Angles, Video, Manuals)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload images (JPG/PNG/WebP), PDFs, or videos directly to your VPS server, or paste a URL.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={mediaFileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,video/mp4,video/webm,video/quicktime"
                  onChange={(e) => handleMediaFilesUpload(e.target.files)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingMedia}
                  onClick={() => mediaFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1e2251] hover:bg-[#2a306e] text-white font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {uploadingMedia ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{uploadingMedia ? "Uploading..." : "Upload Photos / Files"}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMedia((prev) => [
                      ...prev,
                      {
                        mediaType: prev.length === 0 ? "MAIN" : "ADDITIONAL",
                        url: "",
                        altText: name,
                        sortOrder: prev.length,
                        isPrimary: prev.length === 0,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#EAE4DC] bg-white hover:bg-[#FAF8F5] text-[#202321] font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Media URL
                </button>
              </div>
            </div>

            {/* Drag-and-Drop Upload Area */}
            <div
              onClick={() => !uploadingMedia && mediaFileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!uploadingMedia) {
                  handleMediaFilesUpload(e.dataTransfer.files);
                }
              }}
              className="border-2 border-dashed border-[#d8d0c5] hover:border-[#1e2251] rounded-xl p-6 text-center bg-[#FAF8F5] transition-colors cursor-pointer"
            >
              <Upload className="w-7 h-7 text-slate-400 mx-auto mb-2" />
              <p className="text-xs font-semibold text-[#202321]">
                Click or drag &amp; drop product images, PDF manuals, or videos here
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Stored directly on your VPS server &middot; Images up to 10MB, PDFs up to 20MB, Videos up to 50MB
              </p>
            </div>

            {media.map((m, idx) => {
              const isPdf = m.mediaType === "MANUAL" || m.url.toLowerCase().endsWith(".pdf");
              const isVideo =
                m.mediaType === "VIDEO" ||
                /\.(mp4|webm|mov)$/i.test(m.url);

              return (
                <div
                  key={idx}
                  draggable
                  onDragStart={() => setDraggedMediaIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedMediaIdx !== null && draggedMediaIdx !== idx) {
                      moveMediaItem(draggedMediaIdx, idx);
                    }
                    setDraggedMediaIdx(null);
                  }}
                  onDragEnd={() => setDraggedMediaIdx(null)}
                  className={`grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl bg-[#FAF8F5] border transition-colors ${
                    draggedMediaIdx === idx
                      ? "border-[#1e2251] opacity-60"
                      : "border-[#EAE4DC]"
                  }`}
                >
                  {/* Drag Handle + Order + Preview */}
                  <div className="sm:col-span-2 flex items-center gap-2">
                    <span
                      title="Drag to reorder for storefront"
                      className="text-slate-400 hover:text-[#1e2251] cursor-grab active:cursor-grabbing shrink-0"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-bold text-slate-500 w-5 shrink-0">
                      #{idx + 1}
                    </span>
                    {m.url && !isPdf && !isVideo ? (
                      <img
                        src={m.url}
                        alt={m.altText || "Preview"}
                        className="w-11 h-11 rounded-lg object-cover border border-[#EAE4DC] bg-white shrink-0"
                      />
                    ) : isPdf ? (
                      <div className="w-11 h-11 rounded-lg border border-[#EAE4DC] bg-white flex items-center justify-center text-red-600 shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                    ) : isVideo ? (
                      <div className="w-11 h-11 rounded-lg border border-[#EAE4DC] bg-white flex items-center justify-center text-indigo-600 shrink-0">
                        <Film className="w-5 h-5" />
                      </div>
                    ) : (
                      <div className="w-11 h-11 rounded-lg border border-[#EAE4DC] bg-white flex items-center justify-center text-slate-400 shrink-0">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                    )}
                  </div>

                  <select
                    value={m.mediaType}
                    onChange={(e) => {
                      const next = [...media];
                      next[idx].mediaType = e.target.value as PimMediaType;
                      setMedia(next);
                    }}
                    className="sm:col-span-2 px-2 py-1.5 rounded border border-[#EAE4DC] bg-white text-xs"
                  >
                    {MEDIA_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={m.url}
                    onChange={(e) => {
                      const next = [...media];
                      next[idx].url = e.target.value;
                      setMedia(next);
                    }}
                    placeholder="Uploaded path or Image / Video / PDF URL"
                    className="sm:col-span-3 px-2 py-1.5 rounded border border-[#EAE4DC] bg-white text-xs"
                  />

                  <input
                    type="text"
                    value={m.altText}
                    onChange={(e) => {
                      const next = [...media];
                      next[idx].altText = e.target.value;
                      setMedia(next);
                    }}
                    placeholder="Alt Text"
                    className="sm:col-span-2 px-2 py-1.5 rounded border border-[#EAE4DC] bg-white text-xs"
                  />

                  <div className="sm:col-span-3 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      title="Move up"
                      disabled={idx === 0}
                      onClick={() => moveMediaItem(idx, idx - 1)}
                      className="p-1.5 rounded border border-[#EAE4DC] bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Move down"
                      disabled={idx === media.length - 1}
                      onClick={() => moveMediaItem(idx, idx + 1)}
                      className="p-1.5 rounded border border-[#EAE4DC] bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <label
                      title="Upload file for this row"
                      className="p-1.5 rounded border border-[#EAE4DC] bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,video/mp4,video/webm,video/quicktime"
                        className="hidden"
                        onChange={(e) => handleMediaFilesUpload(e.target.files, idx)}
                      />
                    </label>
                    <button
                      type="button"
                      title={m.isPrimary ? "Primary image" : "Set as primary"}
                      onClick={() =>
                        setMedia((prev) =>
                          prev.map((item, i) => ({ ...item, isPrimary: i === idx }))
                        )
                      }
                      className={`p-1.5 rounded border cursor-pointer ${
                        m.isPrimary
                          ? "bg-amber-50 border-amber-300 text-amber-600"
                          : "bg-white border-[#EAE4DC] text-slate-400 hover:text-amber-500"
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${m.isPrimary ? "fill-amber-500" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMedia((prev) =>
                          prev
                            .filter((_, i) => i !== idx)
                            .map((item, i) => ({ ...item, sortOrder: i }))
                        )
                      }
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "variants" && (
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold uppercase tracking-wider text-slate-500">
                Variants &amp; SKUs ({variants.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      sku: "",
                      variantName: `Variant ${prev.length + 1}`,
                      color: "",
                      sizeOrStyle: "",
                      packCount: 1,
                      barcode: "",
                      mrp: 0,
                      sellingPrice: 0,
                      bulkPrice: 0,
                      bulkMoq: 10,
                      promotionalPrice: 0,
                      costPrice: 0,
                      packagingCost: 0,
                      shippingCost: 0,
                      availableQuantity: 0,
                      reorderThreshold: 5,
                      warehouseName: "Main Warehouse",
                      binRackLocation: "",
                      batchNumber: "",
                      isActive: true,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#202321] text-white font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Variant
              </button>
            </div>
            {variants.map((v, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-[#202321]">
                    Variant #{idx + 1}: {v.variantName || v.sku || "Untitled"}
                  </span>
                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-600 hover:text-red-700 text-xs font-semibold cursor-pointer"
                    >
                      Remove Variant
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      SKU <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={v.sku}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].sku = e.target.value.toUpperCase();
                        setVariants(next);
                      }}
                      placeholder="e.g. TQ-TOY-023"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Variant Name <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={v.variantName}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].variantName = e.target.value;
                        setVariants(next);
                      }}
                      placeholder="e.g. Standard"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Colour
                    </label>
                    <input
                      type="text"
                      value={v.color}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].color = e.target.value;
                        setVariants(next);
                      }}
                      placeholder="e.g. Red"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Size / Style
                    </label>
                    <input
                      type="text"
                      value={v.sizeOrStyle}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].sizeOrStyle = e.target.value;
                        setVariants(next);
                      }}
                      placeholder="e.g. Medium"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Barcode / EAN
                    </label>
                    <input
                      type="text"
                      value={v.barcode}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].barcode = e.target.value;
                        setVariants(next);
                      }}
                      placeholder="Scan or enter barcode"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white font-mono text-xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "pricing" && (
          <div className="space-y-5">
            {/* Tax & GST Settings */}
            <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC] space-y-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#202321]">
                  Tax &amp; GST Configuration
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Set the HSN code, GST percentage, and whether your selling price includes or excludes GST.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#202321] mb-1">
                    HSN Code
                  </label>
                  <input
                    type="text"
                    value={hsnCode}
                    onChange={(e) => setHsnCode(e.target.value)}
                    placeholder="e.g. 95030090"
                    className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-white font-mono text-xs"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Standard toys HSN starts with 9503
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202321] mb-1">
                    GST Rate (%)
                  </label>
                  <select
                    value={gstRate}
                    onChange={(e) => setGstRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-white text-xs"
                  >
                    <option value="0">0% (Exempt)</option>
                    <option value="5">5%</option>
                    <option value="12">12% (Standard Toys)</option>
                    <option value="18">18%</option>
                  </select>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Applied GST rate displayed on product page
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202321] mb-2">
                  GST Pricing Mode
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setGstIncluded(false)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      !gstIncluded
                        ? "border-[#202321] bg-white ring-1 ring-[#202321] shadow-2xs"
                        : "border-[#EAE4DC] bg-white/60 hover:border-slate-400"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#202321]">
                        GST Excluded (GST Extra)
                      </span>
                      <span
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          !gstIncluded ? "border-[#202321] bg-[#202321]" : "border-slate-300"
                        }`}
                      >
                        {!gstIncluded && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Product page shows &ldquo;GST ({gstRate}%) extra&rdquo;.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGstIncluded(true)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      gstIncluded
                        ? "border-[#202321] bg-white ring-1 ring-[#202321] shadow-2xs"
                        : "border-[#EAE4DC] bg-white/60 hover:border-slate-400"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[#202321]">
                        GST Included
                      </span>
                      <span
                        className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                          gstIncluded ? "border-[#202321] bg-[#202321]" : "border-slate-300"
                        }`}
                      >
                        {gstIncluded && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Selling price already includes {gstRate}% GST.
                    </p>
                  </button>
                </div>
              </div>
            </div>

            {/* Variant Pricing & Margin Cards */}
            <div className="space-y-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#202321]">
                  Variant Pricing &amp; Margin Breakdown
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Enter customer-facing prices on the left and your internal costs on the right to calculate estimated profit.
                </p>
              </div>

              {variants.map((v, idx) => {
                const totalCost =
                  Number(v.costPrice || 0) +
                  Number(v.packagingCost || 0) +
                  Number(v.shippingCost || 0);
                const effectiveSelling =
                  Number(v.promotionalPrice || 0) > 0
                    ? Number(v.promotionalPrice)
                    : Number(v.sellingPrice || 0);
                const profit = effectiveSelling - totalCost;
                const marginPct =
                  effectiveSelling > 0 ? ((profit / effectiveSelling) * 100).toFixed(1) : "0.0";

                return (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#EAE4DC]/80">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-white border border-[#EAE4DC] font-mono text-xs font-bold text-[#202321]">
                          {v.sku || `Variant #${idx + 1}`}
                        </span>
                        {v.variantName && (
                          <span className="text-xs font-medium text-slate-600">
                            {v.variantName}
                          </span>
                        )}
                      </div>
                      {canViewFinancials && (
                        <div className="flex items-center gap-3 text-xs">
                          <span className="text-slate-500">
                            Total Cost: <strong className="text-[#202321]">₹{totalCost.toFixed(2)}</strong>
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-bold border ${
                              profit >= 0
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                          >
                            Est. Margin: ₹{profit.toFixed(2)} ({marginPct}%)
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#202321] mb-1">
                          MRP (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={v.mrp}
                          onChange={(e) => {
                            const next = [...variants];
                            next[idx].mrp = Number(e.target.value);
                            setVariants(next);
                          }}
                          placeholder="0"
                          className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-white text-xs font-mono"
                        />
                        <span className="text-[10px] text-slate-500 mt-0.5 block">
                          Maximum Retail Price (shown crossed-out)
                        </span>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#202321] mb-1">
                          Selling Price (₹) <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={v.sellingPrice}
                          onChange={(e) => {
                            const next = [...variants];
                            next[idx].sellingPrice = Number(e.target.value);
                            setVariants(next);
                          }}
                          placeholder="0"
                          className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-white text-xs font-mono"
                        />
                        <span className="text-[10px] text-slate-500 mt-0.5 block">
                          Regular customer price
                        </span>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#202321] mb-1">
                          Promo / Offer Price (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={v.promotionalPrice}
                          onChange={(e) => {
                            const next = [...variants];
                            next[idx].promotionalPrice = Number(e.target.value);
                            setVariants(next);
                          }}
                          placeholder="0"
                          className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-white text-xs font-mono"
                        />
                        <span className="text-[10px] text-slate-500 mt-0.5 block">
                          Optional sale price (leave 0 if none)
                        </span>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                          Bulk / Wholesale Price (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={v.bulkPrice ?? 0}
                          onChange={(e) => {
                            const next = [...variants];
                            next[idx].bulkPrice = Number(e.target.value);
                            setVariants(next);
                          }}
                          placeholder="0"
                          className="w-full px-3 py-2 rounded-lg border border-indigo-200 bg-indigo-50/40 text-xs font-mono"
                        />
                        <span className="text-[10px] text-slate-500 mt-0.5 block">
                          Shown only to approved bulk buyers (0 = quote on request)
                        </span>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                          Bulk MOQ (pcs)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={v.bulkMoq ?? 10}
                          onChange={(e) => {
                            const next = [...variants];
                            next[idx].bulkMoq = Math.max(1, Number(e.target.value) || 1);
                            setVariants(next);
                          }}
                          placeholder="10"
                          className="w-full px-3 py-2 rounded-lg border border-indigo-200 bg-indigo-50/40 text-xs font-mono"
                        />
                        <span className="text-[10px] text-slate-500 mt-0.5 block">
                          Minimum order quantity per quote
                        </span>
                      </div>

                      {canViewFinancials && (
                        <>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#202321] mb-1">
                              Purchase Cost (₹)
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={v.costPrice}
                              onChange={(e) => {
                                const next = [...variants];
                                next[idx].costPrice = Number(e.target.value);
                                setVariants(next);
                              }}
                              placeholder="0"
                              className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-white text-xs font-mono"
                            />
                            <span className="text-[10px] text-slate-500 mt-0.5 block">
                              Your wholesale / supplier cost
                            </span>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#202321] mb-1">
                              Packaging Cost (₹)
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={v.packagingCost}
                              onChange={(e) => {
                                const next = [...variants];
                                next[idx].packagingCost = Number(e.target.value);
                                setVariants(next);
                              }}
                              placeholder="0"
                              className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-white text-xs font-mono"
                            />
                            <span className="text-[10px] text-slate-500 mt-0.5 block">
                              Box, bubble wrap, and tape cost
                            </span>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#202321] mb-1">
                              Shipping Cost (₹)
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={v.shippingCost}
                              onChange={(e) => {
                                const next = [...variants];
                                next[idx].shippingCost = Number(e.target.value);
                                setVariants(next);
                              }}
                              placeholder="0"
                              className="w-full px-3 py-2 rounded-lg border border-[#EAE4DC] bg-white text-xs font-mono"
                            />
                            <span className="text-[10px] text-slate-500 mt-0.5 block">
                              Your courier expense per unit
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "inventory" && (
          <div className="space-y-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#202321]">
                Stock &amp; Warehouse Locations
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Manage available stock quantities, low-stock alert thresholds, and shelf locations.
              </p>
            </div>
            {variants.map((v, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC] space-y-2.5">
                <div className="font-bold text-xs text-[#202321]">
                  {v.sku || v.variantName}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Available Stock Qty
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={v.availableQuantity}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].availableQuantity = Number(e.target.value);
                        setVariants(next);
                      }}
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Low Stock Alert At
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={v.reorderThreshold}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].reorderThreshold = Number(e.target.value);
                        setVariants(next);
                      }}
                      placeholder="5"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Warehouse Name
                    </label>
                    <input
                      type="text"
                      value={v.warehouseName}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].warehouseName = e.target.value;
                        setVariants(next);
                      }}
                      placeholder="Main Warehouse"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Bin / Rack Location
                    </label>
                    <input
                      type="text"
                      value={v.binRackLocation}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].binRackLocation = e.target.value;
                        setVariants(next);
                      }}
                      placeholder="e.g. A-04"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4DC] bg-white text-xs font-mono"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "compliance" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="inline-flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={bisApplicable}
                onChange={(e) => setBisApplicable(e.target.checked)}
              />
              <span>BIS / ISI Toy Certification Applicable</span>
            </label>
            <select
              value={verificationStatus}
              onChange={(e) =>
                setVerificationStatus(e.target.value as ComplianceVerificationStatus)
              }
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            >
              <option value="UNVERIFIED">Unverified</option>
              <option value="PENDING_REVIEW">Pending Review</option>
              <option value="VERIFIED">Verified (Requires Evidence)</option>
              <option value="EXPIRED">Expired</option>
            </select>
            <input
              type="text"
              value={bisLicenceRef}
              onChange={(e) => setBisLicenceRef(e.target.value)}
              placeholder="BIS Licence Reference (e.g. CM/L-XXXXXXXX)"
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            />
            <input
              type="text"
              value={manufacturerImporter}
              onChange={(e) => setManufacturerImporter(e.target.value)}
              placeholder="Manufacturer / Importer Details *"
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            />
            <input
              type="text"
              value={ageWarning}
              onChange={(e) => setAgeWarning(e.target.value)}
              placeholder="Age Warning (e.g. Not suitable for children under 3 years)"
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            />
            <input
              type="text"
              value={complianceDocUrl}
              onChange={(e) => setComplianceDocUrl(e.target.value)}
              placeholder="Supporting Certificate / Test Report URL"
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            />
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={chokingHazard}
                onChange={(e) => setChokingHazard(e.target.checked)}
              />
              <span>Choking Hazard Warning</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={smallPartsWarning}
                onChange={(e) => setSmallPartsWarning(e.target.checked)}
              />
              <span>Contains Small Parts Warning</span>
            </label>
          </div>
        )}

        {activeTab === "shipping" && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <input
              type="number"
              value={pkgLength}
              onChange={(e) => setPkgLength(e.target.value)}
              placeholder="Packed Length (cm)"
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            />
            <input
              type="number"
              value={pkgWidth}
              onChange={(e) => setPkgWidth(e.target.value)}
              placeholder="Packed Width (cm)"
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            />
            <input
              type="number"
              value={pkgHeight}
              onChange={(e) => setPkgHeight(e.target.value)}
              placeholder="Packed Height (cm)"
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            />
            <input
              type="number"
              value={actualWeight}
              onChange={(e) => setActualWeight(e.target.value)}
              placeholder="Actual Weight (g)"
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            />
            <div className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-slate-50 font-semibold">
              Volumetric: {volumetricWeightGrams} g
            </div>
            <select
              value={shippingClass}
              onChange={(e) => setShippingClass(e.target.value as PimShippingClass)}
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            >
              <option value="STANDARD">Standard</option>
              <option value="OVERSIZED">Oversized</option>
              <option value="HEAVY">Heavy</option>
              <option value="EXPRESS_ELIGIBLE">Express Eligible</option>
            </select>
            <input
              type="number"
              value={dispatchSlaHours}
              onChange={(e) => setDispatchSlaHours(e.target.value)}
              placeholder="Dispatch SLA (hours)"
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            />
            <input
              type="number"
              value={returnWindowDays}
              onChange={(e) => setReturnWindowDays(e.target.value)}
              placeholder="Return Window (days)"
              className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
            />
            <label className="inline-flex items-center gap-2 col-span-2">
              <input
                type="checkbox"
                checked={isFragile}
                onChange={(e) => setIsFragile(e.target.checked)}
              />
              <span>Fragile Handling Required</span>
            </label>
          </div>
        )}

        {activeTab === "channels" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="SEO Title"
                className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
              />
              <input
                type="text"
                value={primaryKeyword}
                onChange={(e) => setPrimaryKeyword(e.target.value)}
                placeholder="Primary Keyword"
                className="px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
              />
              <textarea
                rows={2}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="Meta Description"
                className="md:col-span-2 px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
              />
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Tags (comma-separated)"
                className="md:col-span-2 px-3 py-2 rounded-lg border border-[#EAE4DC] bg-[#FAF8F5]"
              />
            </div>

            <div className="space-y-3 pt-4 border-t border-[#EAE4DC]">
              <h3 className="font-bold uppercase tracking-wider text-slate-500">
                Multi-Channel Listing Overrides (Website, Amazon, Flipkart, Meesho, Instagram)
              </h3>
              {CHANNELS.map((ch) => (
                <div key={ch} className="grid grid-cols-1 md:grid-cols-4 gap-2 p-3 rounded-xl bg-[#FAF8F5] border border-[#EAE4DC] items-center">
                  <div className="font-bold">{ch}</div>
                  <input
                    type="text"
                    value={channelListings[ch].titleOverride}
                    onChange={(e) =>
                      setChannelListings((prev) => ({
                        ...prev,
                        [ch]: { ...prev[ch], titleOverride: e.target.value },
                      }))
                    }
                    placeholder="Title Override (optional)"
                    className="px-2 py-1.5 rounded border border-[#EAE4DC] bg-white"
                  />
                  <input
                    type="number"
                    value={channelListings[ch].priceOverride}
                    onChange={(e) =>
                      setChannelListings((prev) => ({
                        ...prev,
                        [ch]: { ...prev[ch], priceOverride: e.target.value },
                      }))
                    }
                    placeholder="Channel Price Override"
                    className="px-2 py-1.5 rounded border border-[#EAE4DC] bg-white"
                  />
                  <select
                    value={channelListings[ch].publicationStatus}
                    onChange={(e) =>
                      setChannelListings((prev) => ({
                        ...prev,
                        [ch]: {
                          ...prev[ch],
                          publicationStatus: e.target.value as ChannelPublicationStatus,
                        },
                      }))
                    }
                    className="px-2 py-1.5 rounded border border-[#EAE4DC] bg-white"
                  >
                    <option value="NOT_LISTED">Not Listed</option>
                    <option value="DRAFT">Draft</option>
                    <option value="READY">Ready</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="PAUSED">Paused</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
