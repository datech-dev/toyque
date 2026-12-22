"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { productCreateSchema, ProductCreateInput } from "@/lib/validations/product";
import {
  createProductAction,
  updateProductAction,
  createCategoryAction,
  getNextSkuAction,
} from "@/actions/product.actions";
import {
  Layers,
  Image as ImageIcon,
  Plus,
  Trash2,
  Loader2,
  Package,
  Upload,
  Star,
  Check,
  FolderPlus,
  Sparkles,
  Barcode,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";

interface CategoryOption {
  id: string;
  name: string;
  slug?: string;
}

interface ProductFormProps {
  categories: CategoryOption[];
  initialData?: Partial<ProductCreateInput> & { id?: string };
  isEditing?: boolean;
}

export function ProductForm({
  categories: initialCategories,
  initialData,
  isEditing = false,
}: ProductFormProps) {
  const router = useRouter();
  const [categoriesList, setCategoriesList] = useState<CategoryOption[]>(initialCategories);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  // New Category inline creation state
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductCreateInput>({
    resolver: zodResolver(productCreateSchema) as any,
    defaultValues: {
      name: initialData?.name || "",
      slug: initialData?.slug || "",
      categoryId: initialData?.categoryId || initialCategories[0]?.id || "",
      targetAgeGroup: initialData?.targetAgeGroup || "All Ages",
      material: initialData?.material || "",
      dimensions: initialData?.dimensions || "",
      description: initialData?.description || "",
      isActive: initialData?.isActive ?? true,
      variants: initialData?.variants && initialData.variants.length > 0
        ? initialData.variants
        : [
            {
              sku: "",
              variantName: "Standard",
              color: "",
              sizeOrStyle: "",
              packCount: 1,
              costPrice: 100,
              sellingPrice: 199,
              mrp: 299,
              barcode: "",
              availableQuantity: 10,
              isActive: true,
            },
          ],
      images: initialData?.images && initialData.images.length > 0
        ? initialData.images
        : [],
    },
  });

  const {
    fields: variantFields,
    append: appendVariant,
    remove: removeVariant,
  } = useFieldArray({
    control,
    name: "variants",
  });

  const {
    fields: imageFields,
    append: appendImage,
    remove: removeImage,
    replace: replaceImages,
    move: moveImageField,
  } = useFieldArray({
    control,
    name: "images",
  });

  const selectedCategoryId = watch("categoryId");
  const productName = watch("name");
  const currentImages = watch("images");

  // Auto-generate slug from name if creating
  useEffect(() => {
    if (!isEditing && productName) {
      const generatedSlug = productName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      setValue("slug", generatedSlug, { shouldValidate: true });
    }
  }, [productName, isEditing, setValue]);

  // Auto-assign SKU on category selection if SKU is empty
  useEffect(() => {
    if (!isEditing && selectedCategoryId) {
      getNextSkuAction(selectedCategoryId, 0, variantFields.length || 1).then((res) => {
        if (res.success && res.sku) {
          // If the first variant has no SKU, populate it
          const currentFirstSku = watch("variants.0.sku");
          if (!currentFirstSku || currentFirstSku.trim() === "") {
            setValue("variants.0.sku", res.sku);
            setValue("variants.0.barcode", res.sku);
          }
        }
      });
    }
  }, [selectedCategoryId, isEditing, variantFields.length, setValue, watch]);

  // Handle Quick Category Creation
  const handleCreateCategory = async () => {
    if (!newCategoryName.trim() || newCategoryName.trim().length < 2) {
      toast.error("Please enter a category name (at least 2 characters).");
      return;
    }

    setCreatingCategory(true);
    try {
      const res = await createCategoryAction(newCategoryName.trim());
      if (!res.success || !res.data) {
        toast.error(res.error || "Failed to create category");
        return;
      }

      const created = res.data;
      setCategoriesList((prev) => [...prev, { id: created.id, name: created.name, slug: created.slug }]);
      setValue("categoryId", created.id, { shouldValidate: true });

      // Automatically compute the new SKU sequence for the new category
      const skuRes = await getNextSkuAction(created.id, 0, variantFields.length || 1);
      if (skuRes.success && skuRes.sku) {
        setValue("variants.0.sku", skuRes.sku);
        setValue("variants.0.barcode", skuRes.sku);
      }

      toast.success(`Category "${created.name}" created and selected!`);
      setNewCategoryName("");
      setShowNewCategory(false);
    } catch {
      toast.error("Failed to create category.");
    } finally {
      setCreatingCategory(false);
    }
  };

  // Add new variant with auto-incremented SKU
  const handleAddVariant = async () => {
    const nextIdx = variantFields.length;
    let nextSku = "";

    if (selectedCategoryId) {
      const res = await getNextSkuAction(selectedCategoryId, nextIdx, nextIdx + 1);
      if (res.success && res.sku) {
        nextSku = res.sku;
      }
    }

    appendVariant({
      sku: nextSku,
      variantName: `Variant ${nextIdx + 1}`,
      color: "",
      sizeOrStyle: "",
      packCount: 1,
      costPrice: 100,
      sellingPrice: 199,
      bulkPrice: null,
      bulkMoq: 10,
      mrp: 299,
      barcode: nextSku,
      availableQuantity: 10,
      isActive: true,
    });
  };

  // Multiple image upload handler
  const handleImageFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingImages(true);
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append("file", files[i]);
    }

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        toast.error(data.error || "Image upload failed");
        return;
      }

      const newUploaded = data.files.map((f: any, idx: number) => ({
        url: f.url,
        altText: productName || f.filename,
        isPrimary: imageFields.length === 0 && idx === 0,
        sortOrder: imageFields.length + idx,
      }));

      for (const img of newUploaded) {
        appendImage(img);
      }

      toast.success(`${newUploaded.length} image(s) uploaded successfully!`);
    } catch {
      toast.error("Network error while uploading images.");
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // Set primary image
  const setPrimaryImage = (index: number) => {
    const updated = (currentImages || []).map((img, idx) => ({
      ...img,
      isPrimary: idx === index,
    }));
    replaceImages(updated);
  };

  const onSubmit = async (values: ProductCreateInput) => {
    try {
      setLoading(true);
      setError("");

      if (isEditing && initialData?.id) {
        const res = await updateProductAction(initialData.id, values);
        if (!res.success || !res.data) {
          setError(res.error || "Failed to update product");
          return;
        }
        toast.success("Product updated successfully!");
        router.push(`/products/${initialData.id}`);
      } else {
        const res = await createProductAction(values);
        if (!res.success || !res.data) {
          setError(res.error || "Failed to create product");
          return;
        }
        toast.success("Product created successfully!");
        router.push(`/products/${res.data.id}`);
      }
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      {/* 1. Basic Product Info */}
      <div className="bg-card rounded-xl border border-border/80 p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-semibold flex items-center gap-1.5 text-foreground font-heading">
          <Package className="w-4 h-4 text-primary" /> Master Product Details
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Product Name *
            </label>
            <input
              {...register("name")}
              type="text"
              placeholder="e.g. Wooden Rainbow Stacker"
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 focus:ring-1 focus:ring-primary focus:outline-none"
            />
            {errors.name && (
              <p className="text-[11px] text-red-500 mt-1">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              URL Slug *
            </label>
            <input
              {...register("slug")}
              type="text"
              placeholder="e.g. wooden-rainbow-stacker"
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 font-mono focus:ring-1 focus:ring-primary focus:outline-none"
            />
            {errors.slug && (
              <p className="text-[11px] text-red-500 mt-1">{errors.slug.message}</p>
            )}
          </div>

          {/* Category Dropdown with inline creation */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-muted-foreground">
                Category *
              </label>
              <button
                type="button"
                onClick={() => setShowNewCategory(!showNewCategory)}
                className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                {showNewCategory ? "Cancel" : "+ New Category"}
              </button>
            </div>

            {showNewCategory ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Handmade Hairbands"
                  className="w-full text-xs rounded-lg border border-primary/50 bg-background px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleCreateCategory}
                  disabled={creatingCategory}
                  className="px-3 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-lg hover:bg-primary/90 flex items-center gap-1 flex-shrink-0"
                >
                  {creatingCategory ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  Save
                </button>
              </div>
            ) : (
              <select
                {...register("categoryId")}
                className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 focus:ring-1 focus:ring-primary focus:outline-none"
              >
                {categoriesList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            {errors.categoryId && (
              <p className="text-[11px] text-red-500 mt-1">{errors.categoryId.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Target Age Group
            </label>
            <select
              {...register("targetAgeGroup")}
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 focus:ring-1 focus:ring-primary focus:outline-none"
            >
              <option value="All Ages">All Ages</option>
              <option value="0–2 Years">0–2 Years</option>
              <option value="3–5 Years">3–5 Years</option>
              <option value="6–8 Years">6–8 Years</option>
              <option value="9+ Years">9+ Years</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Material (Optional)
            </label>
            <input
              {...register("material")}
              type="text"
              placeholder="e.g. Beechwood / Silk / Brass"
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              Dimensions / Specs (Optional)
            </label>
            <input
              {...register("dimensions")}
              type="text"
              placeholder="e.g. 20cm x 15cm"
              className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-1">
            Description
          </label>
          <textarea
            {...register("description")}
            rows={3}
            placeholder="Detailed description of the product..."
            className="w-full text-xs rounded-lg border border-border bg-background px-3 py-2 focus:ring-1 focus:ring-primary focus:outline-none"
          />
        </div>
      </div>

      {/* 2. Product Images Gallery & Multi-Upload */}
      <div className="bg-card rounded-xl border border-border/80 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold flex items-center gap-1.5 text-foreground font-heading">
              <ImageIcon className="w-4 h-4 text-primary" /> Product Imagery
            </h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Upload multiple images. Click the star icon to designate the primary catalog image.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingImages}
            className="px-3.5 py-1.5 bg-secondary text-secondary-foreground hover:bg-secondary/80 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors border border-border"
          >
            {uploadingImages ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5" />
            )}
            Upload Images
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            onChange={handleImageFilesSelected}
          />
        </div>

        {/* Upload Drop Area / Previews */}
        {imageFields.length === 0 ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors bg-muted/10"
          >
            <Upload className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-xs font-medium text-foreground">Click or drag images to upload</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">PNG, JPG, WebP up to 10MB each</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {imageFields.map((field, index) => {
              const isPrimary = watch(`images.${index}.isPrimary`);
              const url = watch(`images.${index}.url`);

              return (
                <div
                  key={field.id}
                  className={`relative group rounded-lg overflow-hidden border aspect-square bg-muted/20 ${
                    isPrimary ? "border-primary ring-2 ring-primary/20" : "border-border"
                  }`}
                >
                  <Image
                    src={url}
                    alt="Product preview"
                    fill
                    className="object-cover"
                  />

                  {/* Position Badge */}
                  <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-black/65 text-white">
                    #{index + 1}
                  </span>

                  {/* Primary Badge */}
                  {isPrimary && (
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-primary text-primary-foreground shadow-sm flex items-center gap-0.5">
                      <Star className="w-2.5 h-2.5 fill-current" /> Primary
                    </span>
                  )}

                  {/* Hover Actions */}
                  <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1">
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => moveImageField(index, index - 1)}
                        title="Move left"
                        className="p-1.5 rounded-full bg-white text-charcoal hover:bg-white/90 text-xs shadow"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {index < imageFields.length - 1 && (
                      <button
                        type="button"
                        onClick={() => moveImageField(index, index + 1)}
                        title="Move right"
                        className="p-1.5 rounded-full bg-white text-charcoal hover:bg-white/90 text-xs shadow"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {!isPrimary && (
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(index)}
                        title="Set as primary"
                        className="p-1.5 rounded-full bg-white text-charcoal hover:bg-white/90 text-xs shadow"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      title="Delete image"
                      className="p-1.5 rounded-full bg-red-600 text-white hover:bg-red-700 text-xs shadow"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Variant Matrix with Auto-Incremented SKU & Barcode */}
      <div className="bg-card rounded-xl border border-border/80 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold flex items-center gap-1.5 text-foreground font-heading">
              <Layers className="w-4 h-4 text-primary" /> Product Variants
            </h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Unique Code 128 barcodes and SKUs are automatically generated.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddVariant}
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Variant
          </button>
        </div>

        <div className="space-y-4">
          {variantFields.map((field, index) => {
            const currentSku = watch(`variants.${index}.sku`);
            const currentBarcode = watch(`variants.${index}.barcode`);

            return (
              <div
                key={field.id}
                className="p-4 rounded-lg border border-border/70 bg-muted/20 space-y-3 relative"
              >
                {variantFields.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeVariant(index)}
                    className="absolute top-3 right-3 text-red-500 hover:text-red-700 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-muted-foreground">
                        SKU (Auto) *
                      </label>
                      <span className="text-[10px] text-primary flex items-center gap-0.5 font-medium">
                        <Sparkles className="w-2.5 h-2.5" /> Sequential
                      </span>
                    </div>
                    <input
                      {...register(`variants.${index}.sku` as const)}
                      type="text"
                      placeholder="e.g. RA-CL-37"
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setValue(`variants.${index}.sku`, val);
                        setValue(`variants.${index}.barcode`, val);
                      }}
                      className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5 font-mono uppercase focus:ring-1 focus:ring-primary focus:outline-none font-bold text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Variant Name *
                    </label>
                    <input
                      {...register(`variants.${index}.variantName` as const)}
                      type="text"
                      placeholder="e.g. Standard / Large"
                      className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5 focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Color (Optional)
                    </label>
                    <input
                      {...register(`variants.${index}.color` as const)}
                      type="text"
                      placeholder="e.g. Pastel Pink"
                      className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5 focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Size / Style (Optional)
                    </label>
                    <input
                      {...register(`variants.${index}.sizeOrStyle` as const)}
                      type="text"
                      placeholder="e.g. Medium"
                      className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5 focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Cost Price (₹) *
                    </label>
                    <input
                      {...register(`variants.${index}.costPrice` as const)}
                      type="number"
                      step="0.01"
                      className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5 font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Selling Price (₹) *
                    </label>
                    <input
                      {...register(`variants.${index}.sellingPrice` as const)}
                      type="number"
                      step="0.01"
                      className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5 font-mono focus:ring-1 focus:ring-primary focus:outline-none font-bold text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      MRP (₹)
                    </label>
                    <input
                      {...register(`variants.${index}.mrp` as const)}
                      type="number"
                      step="0.01"
                      className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5 font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                      Initial Stock
                    </label>
                    <input
                      {...register(`variants.${index}.availableQuantity` as const)}
                      type="number"
                      className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5 font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-muted-foreground">
                        Code 128 Barcode
                      </label>
                      <Barcode className="w-3 h-3 text-muted-foreground" />
                    </div>
                    <input
                      {...register(`variants.${index}.barcode` as const)}
                      type="text"
                      placeholder="Auto from SKU"
                      className="w-full text-xs rounded border border-border bg-background px-2.5 py-1.5 font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-border/60">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-5 py-2.5 text-xs font-semibold rounded-lg border border-border hover:bg-muted text-foreground transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || uploadingImages}
          className="px-6 py-2.5 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2 shadow-sm disabled:opacity-50 transition-colors"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {isEditing ? "Save Product Changes" : "Create Product & Generate Barcodes"}
        </button>
      </div>
    </form>
  );
}
