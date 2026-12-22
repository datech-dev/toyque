import { prisma } from "@/lib/prisma";
import {
  ChannelPublicationStatus,
  ComplianceVerificationStatus,
  GenderSuitability,
  ListingChannel,
  PimMediaType,
  PimProductStatus,
  PimProductType,
  PimShippingClass,
  Prisma,
} from "@prisma/client";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import {
  getEffectiveCategoryAttributes,
  validateDynamicAttributes,
} from "./pim-category.service";
import { logAudit } from "./audit.service";

export function computeVolumetricWeightGrams(
  lengthCm?: number | null,
  widthCm?: number | null,
  heightCm?: number | null
): number | null {
  if (!lengthCm || !widthCm || !heightCm || lengthCm <= 0 || widthCm <= 0 || heightCm <= 0) {
    return null;
  }
  // Standard courier volumetric formula: (L * W * H) / 5000 kg -> * 1000 g
  return Math.round(((lengthCm * widthCm * heightCm) / 5000) * 1000 * 100) / 100;
}

export function computeVariantMargin(params: {
  sellingPrice: number;
  costPrice: number;
  packagingCost?: number;
  shippingCost?: number;
}) {
  const totalCost =
    (params.costPrice || 0) +
    (params.packagingCost || 0) +
    (params.shippingCost || 0);
  const profit = Math.round((params.sellingPrice - totalCost) * 100) / 100;
  const marginPercent =
    params.sellingPrice > 0
      ? Math.round((profit / params.sellingPrice) * 10000) / 100
      : 0;
  return { totalCost, profit, marginPercent };
}

export function computeChannelReadiness(params: {
  channel: ListingChannel;
  name: string;
  description?: string | null;
  hasMainImage: boolean;
  hasPrice: boolean;
  hasHsn: boolean;
  hasBrand: boolean;
  hasCompliance: boolean;
  hasShippingDims: boolean;
  titleOverride?: string | null;
  priceOverride?: number | null;
}): { score: number; missingFields: string[] } {
  const checks: Array<{ ok: boolean; label: string }> = [
    { ok: Boolean(params.titleOverride || params.name), label: "Title" },
    { ok: Boolean(params.description && params.description.length >= 20), label: "Description" },
    { ok: params.hasMainImage, label: "Main Image" },
    { ok: Boolean(params.priceOverride || params.hasPrice), label: "Selling Price" },
  ];

  if (
    params.channel === ListingChannel.AMAZON_INDIA ||
    params.channel === ListingChannel.FLIPKART ||
    params.channel === ListingChannel.MEESHO
  ) {
    checks.push(
      { ok: params.hasHsn, label: "HSN Code" },
      { ok: params.hasCompliance, label: "Compliance & Warnings" },
      { ok: params.hasShippingDims, label: "Packed Dimensions & Weight" }
    );
  }

  const passed = checks.filter((c) => c.ok).length;
  const score = Math.round((passed / checks.length) * 100);
  const missingFields = checks.filter((c) => !c.ok).map((c) => c.label);

  return { score, missingFields };
}

export interface PimProductSaveInput {
  id?: string;
  productCode?: string | null;
  parentSku?: string | null;
  name: string;
  slug?: string;
  categoryId: string;
  subcategoryId?: string | null;
  brand?: string | null;
  manufacturer?: string | null;
  modelNumber?: string | null;
  productType?: PimProductType;
  shortDescription?: string | null;
  description?: string | null;
  highlights?: string[];
  targetAgeGroup?: string | null;
  genderSuitability?: GenderSuitability;
  countryOfOrigin?: string;
  launchDate?: string | null;
  status?: PimProductStatus;
  isStem?: boolean;
  developmentalSkills?: string[];
  // Physical
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  dimensionsUnit?: string;
  netWeightGrams?: number | null;
  material?: string | null;
  color?: string | null;
  shape?: string | null;
  finish?: string | null;
  portability?: string | null;
  assemblyRequirement?: string;
  pieceCount?: number | null;
  // Customer Experience
  boxContents?: string[];
  usageInstructions?: string | null;
  assemblyInstructions?: string | null;
  batteryIncluded?: boolean;
  batteryDetails?: string | null;
  warrantySummary?: string | null;
  returnPolicyRef?: string | null;
  // Tax
  hsnCode?: string | null;
  gstRate?: number;
  gstIncluded?: boolean;
  // Dynamic attributes
  dynamicAttributes?: Record<string, unknown>;
  // Variants
  variants: Array<{
    id?: string;
    sku: string;
    variantName: string;
    color?: string | null;
    sizeOrStyle?: string | null;
    packCount?: number;
    barcode?: string | null;
    mrp?: number | null;
    sellingPrice: number;
    bulkPrice?: number | null;
    bulkMoq?: number;
    promotionalPrice?: number | null;
    costPrice: number;
    packagingCost?: number;
    shippingCost?: number;
    couponEligible?: boolean;
    availableQuantity: number;
    reorderThreshold?: number;
    warehouseName?: string | null;
    binRackLocation?: string | null;
    batchNumber?: string | null;
    isActive?: boolean;
  }>;
  // Media
  media?: Array<{
    mediaType: PimMediaType;
    url: string;
    altText?: string | null;
    sortOrder?: number;
    isPrimary?: boolean;
  }>;
  // Compliance
  compliance?: {
    bisApplicable?: boolean;
    bisLicenceRef?: string | null;
    verificationStatus?: ComplianceVerificationStatus;
    manufacturerImporter?: string | null;
    countryOfOrigin?: string;
    ageWarning?: string | null;
    chokingHazard?: boolean;
    smallPartsWarning?: boolean;
    batterySafety?: string | null;
    labelRequirements?: string | null;
    documentUrls?: string[];
  };
  // Shipping
  shipping?: {
    packageLengthCm?: number | null;
    packageWidthCm?: number | null;
    packageHeightCm?: number | null;
    actualWeightGrams?: number | null;
    shippingClass?: PimShippingClass;
    isFragile?: boolean;
    dispatchSlaHours?: number;
    shippingEligible?: boolean;
    returnEligible?: boolean;
    returnWindowDays?: number;
  };
  // SEO
  seo?: {
    seoTitle?: string | null;
    metaDescription?: string | null;
    primaryKeyword?: string | null;
    secondaryKeywords?: string[];
    tags?: string[];
    searchSynonyms?: string[];
    canonicalUrl?: string | null;
  };
  // FAQs
  faqs?: Array<{ question: string; answer: string }>;
  // Channel Listings
  channelListings?: Array<{
    channel: ListingChannel;
    externalListingId?: string | null;
    titleOverride?: string | null;
    descriptionOverride?: string | null;
    priceOverride?: number | null;
    promoPriceOverride?: number | null;
    channelCategory?: string | null;
    publicationStatus?: ChannelPublicationStatus;
  }>;
}

export async function upsertPimProduct(input: PimProductSaveInput, actorId: string) {
  if (!input.name || input.name.trim().length < 2) {
    throw new ValidationError("Product name must be at least 2 characters.");
  }
  if (!input.categoryId) {
    throw new ValidationError("Category is required.");
  }
  if (!input.variants || input.variants.length === 0) {
    throw new ValidationError("At least one variant SKU is required.");
  }

  // Validate compliance verification evidence rule
  if (
    input.compliance?.verificationStatus === ComplianceVerificationStatus.VERIFIED &&
    (!input.compliance.documentUrls || input.compliance.documentUrls.length === 0) &&
    !input.compliance.bisLicenceRef
  ) {
    throw new ValidationError(
      "Compliance cannot be marked VERIFIED without a BIS licence reference or supporting document URL."
    );
  }

  // Validate dynamic category attributes against effective schema (including inherited)
  const effectiveCategoryId = input.subcategoryId || input.categoryId;
  const effectiveAttrs = await getEffectiveCategoryAttributes(effectiveCategoryId);
  const dynValidation = validateDynamicAttributes(
    effectiveAttrs,
    input.dynamicAttributes || {}
  );
  if (!dynValidation.valid && input.status === PimProductStatus.ACTIVE) {
    throw new ValidationError(
      dynValidation.errors.map((e) => e.message).join(" ")
    );
  }

  const slugBase = (input.slug?.trim() || input.name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const uniqueSlug = input.id ? slugBase : `${slugBase}-${Date.now().toString(36).slice(-4)}`;

  const productStatus = input.status || PimProductStatus.DRAFT;
  const isActive = productStatus === PimProductStatus.ACTIVE;

  const result = await prisma.$transaction(async (tx) => {
    const commonData = {
      productCode: input.productCode?.trim() || null,
      parentSku: input.parentSku?.trim() || input.variants[0]?.sku?.trim() || null,
      categoryId: input.categoryId,
      subcategoryId: input.subcategoryId || null,
      name: input.name.trim(),
      slug: uniqueSlug,
      shortDescription: input.shortDescription?.trim() || null,
      description: input.description?.trim() || null,
      highlights: input.highlights || [],
      material: input.material?.trim() || null,
      lengthCm: input.lengthCm ?? null,
      widthCm: input.widthCm ?? null,
      heightCm: input.heightCm ?? null,
      dimensionsUnit: input.dimensionsUnit || "cm",
      netWeightGrams: input.netWeightGrams ?? null,
      color: input.color?.trim() || null,
      shape: input.shape?.trim() || null,
      finish: input.finish?.trim() || null,
      portability: input.portability?.trim() || null,
      assemblyRequirement: input.assemblyRequirement || "NONE",
      pieceCount: input.pieceCount ?? null,
      targetAgeGroup: input.targetAgeGroup || null,
      genderSuitability: input.genderSuitability || GenderSuitability.UNISEX,
      brand: input.brand?.trim() || null,
      manufacturer: input.manufacturer?.trim() || null,
      modelNumber: input.modelNumber?.trim() || null,
      productType: input.productType || PimProductType.SIMPLE,
      countryOfOrigin: input.countryOfOrigin || "India",
      launchDate: input.launchDate ? new Date(input.launchDate) : null,
      status: productStatus,
      isActive,
      isStem: Boolean(input.isStem),
      developmentalSkills: input.developmentalSkills || [],
      boxContents: input.boxContents || [],
      usageInstructions: input.usageInstructions?.trim() || null,
      assemblyInstructions: input.assemblyInstructions?.trim() || null,
      batteryIncluded: Boolean(input.batteryIncluded),
      batteryDetails: input.batteryDetails?.trim() || null,
      warrantySummary: input.warrantySummary?.trim() || null,
      returnPolicyRef: input.returnPolicyRef?.trim() || null,
      hsnCode: input.hsnCode?.trim() || null,
      gstRate: input.gstRate ?? 12,
      gstIncluded: Boolean(input.gstIncluded),
      dynamicAttributes: dynValidation.normalized as Prisma.InputJsonValue,
    };

    const product = input.id
      ? await tx.product.update({
          where: { id: input.id },
          data: commonData,
        })
      : await tx.product.create({
          data: commonData,
        });

    // Upsert variants
    for (const v of input.variants) {
      const sku = v.sku.trim().toUpperCase();
      if (!sku) throw new ValidationError("Variant SKU cannot be empty.");

      const existingConflict = await tx.productVariant.findFirst({
        where: { sku, productId: { not: product.id } },
      });
      if (existingConflict) {
        throw new ConflictError(`SKU "${sku}" is already assigned to another product.`);
      }

      const variantData = {
        productId: product.id,
        sku,
        variantName: v.variantName.trim() || "Standard",
        color: v.color?.trim() || null,
        sizeOrStyle: v.sizeOrStyle?.trim() || null,
        packCount: v.packCount || 1,
        barcode: v.barcode?.trim() || sku,
        mrp: v.mrp ?? null,
        sellingPrice: v.sellingPrice,
        bulkPrice: v.bulkPrice !== undefined && v.bulkPrice !== null && v.bulkPrice > 0 ? v.bulkPrice : null,
        bulkMoq: v.bulkMoq && v.bulkMoq > 0 ? Math.floor(v.bulkMoq) : 10,
        promotionalPrice: v.promotionalPrice ?? null,
        costPrice: v.costPrice,
        packagingCost: v.packagingCost ?? 0,
        shippingCost: v.shippingCost ?? 0,
        couponEligible: v.couponEligible !== false,
        availableQuantity: v.availableQuantity,
        reorderThreshold: v.reorderThreshold ?? 5,
        warehouseName: v.warehouseName?.trim() || null,
        binRackLocation: v.binRackLocation?.trim() || null,
        batchNumber: v.batchNumber?.trim() || null,
        isActive: v.isActive !== false,
      };

      if (v.id) {
        await tx.productVariant.update({ where: { id: v.id }, data: variantData });
      } else {
        await tx.productVariant.upsert({
          where: { sku },
          update: variantData,
          create: variantData,
        });
      }
    }

    // Sync Media + legacy ProductImage compatibility
    if (input.media) {
      await tx.productMedia.deleteMany({ where: { productId: product.id } });
      await tx.productImage.deleteMany({ where: { productId: product.id } });
      for (let i = 0; i < input.media.length; i++) {
        const m = input.media[i];
        if (!m.url?.trim()) continue;
        await tx.productMedia.create({
          data: {
            productId: product.id,
            mediaType: m.mediaType,
            url: m.url.trim(),
            altText: m.altText?.trim() || input.name,
            sortOrder: m.sortOrder ?? i,
            isPrimary: Boolean(m.isPrimary || m.mediaType === PimMediaType.MAIN),
          },
        });
        if (m.mediaType !== PimMediaType.VIDEO && m.mediaType !== PimMediaType.MANUAL) {
          await tx.productImage.create({
            data: {
              productId: product.id,
              imageUrl: m.url.trim(),
              altText: m.altText?.trim() || input.name,
              sortOrder: m.sortOrder ?? i,
              isPrimary: Boolean(m.isPrimary || m.mediaType === PimMediaType.MAIN),
            },
          });
        }
      }
    }

    // Sync Dynamic Attribute Relational Values
    for (const def of effectiveAttrs) {
      const val = dynValidation.normalized[def.code];
      if (val === undefined) continue;
      await tx.productAttributeValue.upsert({
        where: { productId_attributeId: { productId: product.id, attributeId: def.id } },
        update: {
          valueText: typeof val === "string" ? val : null,
          valueNumber: typeof val === "number" ? val : null,
          valueBoolean: typeof val === "boolean" ? val : null,
          valueJson: Array.isArray(val) ? (val as Prisma.InputJsonValue) : Prisma.DbNull,
        },
        create: {
          productId: product.id,
          attributeId: def.id,
          valueText: typeof val === "string" ? val : null,
          valueNumber: typeof val === "number" ? val : null,
          valueBoolean: typeof val === "boolean" ? val : null,
          valueJson: Array.isArray(val) ? (val as Prisma.InputJsonValue) : Prisma.DbNull,
        },
      });
    }

    // Compliance
    if (input.compliance) {
      await tx.productCompliance.upsert({
        where: { productId: product.id },
        update: {
          bisApplicable: Boolean(input.compliance.bisApplicable),
          bisLicenceRef: input.compliance.bisLicenceRef?.trim() || null,
          verificationStatus:
            input.compliance.verificationStatus || ComplianceVerificationStatus.UNVERIFIED,
          manufacturerImporter: input.compliance.manufacturerImporter?.trim() || null,
          countryOfOrigin: input.compliance.countryOfOrigin || input.countryOfOrigin || "India",
          ageWarning: input.compliance.ageWarning?.trim() || null,
          chokingHazard: Boolean(input.compliance.chokingHazard),
          smallPartsWarning: Boolean(input.compliance.smallPartsWarning),
          batterySafety: input.compliance.batterySafety?.trim() || null,
          labelRequirements: input.compliance.labelRequirements?.trim() || null,
          documentUrls: input.compliance.documentUrls || [],
        },
        create: {
          productId: product.id,
          bisApplicable: Boolean(input.compliance.bisApplicable),
          bisLicenceRef: input.compliance.bisLicenceRef?.trim() || null,
          verificationStatus:
            input.compliance.verificationStatus || ComplianceVerificationStatus.UNVERIFIED,
          manufacturerImporter: input.compliance.manufacturerImporter?.trim() || null,
          countryOfOrigin: input.compliance.countryOfOrigin || input.countryOfOrigin || "India",
          ageWarning: input.compliance.ageWarning?.trim() || null,
          chokingHazard: Boolean(input.compliance.chokingHazard),
          smallPartsWarning: Boolean(input.compliance.smallPartsWarning),
          batterySafety: input.compliance.batterySafety?.trim() || null,
          labelRequirements: input.compliance.labelRequirements?.trim() || null,
          documentUrls: input.compliance.documentUrls || [],
        },
      });
    }

    // Shipping
    if (input.shipping) {
      const volWeight = computeVolumetricWeightGrams(
        input.shipping.packageLengthCm,
        input.shipping.packageWidthCm,
        input.shipping.packageHeightCm
      );
      await tx.productShipping.upsert({
        where: { productId: product.id },
        update: {
          packageLengthCm: input.shipping.packageLengthCm ?? null,
          packageWidthCm: input.shipping.packageWidthCm ?? null,
          packageHeightCm: input.shipping.packageHeightCm ?? null,
          volumetricWeightGrams: volWeight,
          actualWeightGrams: input.shipping.actualWeightGrams ?? null,
          shippingClass: input.shipping.shippingClass || PimShippingClass.STANDARD,
          isFragile: Boolean(input.shipping.isFragile),
          dispatchSlaHours: input.shipping.dispatchSlaHours ?? 24,
          shippingEligible: input.shipping.shippingEligible !== false,
          returnEligible: input.shipping.returnEligible !== false,
          returnWindowDays: input.shipping.returnWindowDays ?? 7,
        },
        create: {
          productId: product.id,
          packageLengthCm: input.shipping.packageLengthCm ?? null,
          packageWidthCm: input.shipping.packageWidthCm ?? null,
          packageHeightCm: input.shipping.packageHeightCm ?? null,
          volumetricWeightGrams: volWeight,
          actualWeightGrams: input.shipping.actualWeightGrams ?? null,
          shippingClass: input.shipping.shippingClass || PimShippingClass.STANDARD,
          isFragile: Boolean(input.shipping.isFragile),
          dispatchSlaHours: input.shipping.dispatchSlaHours ?? 24,
          shippingEligible: input.shipping.shippingEligible !== false,
          returnEligible: input.shipping.returnEligible !== false,
          returnWindowDays: input.shipping.returnWindowDays ?? 7,
        },
      });
    }

    // SEO
    if (input.seo) {
      await tx.productSeo.upsert({
        where: { productId: product.id },
        update: {
          seoTitle: input.seo.seoTitle?.trim() || null,
          metaDescription: input.seo.metaDescription?.trim() || null,
          primaryKeyword: input.seo.primaryKeyword?.trim() || null,
          secondaryKeywords: input.seo.secondaryKeywords || [],
          tags: input.seo.tags || [],
          searchSynonyms: input.seo.searchSynonyms || [],
          canonicalUrl: input.seo.canonicalUrl?.trim() || null,
        },
        create: {
          productId: product.id,
          seoTitle: input.seo.seoTitle?.trim() || null,
          metaDescription: input.seo.metaDescription?.trim() || null,
          primaryKeyword: input.seo.primaryKeyword?.trim() || null,
          secondaryKeywords: input.seo.secondaryKeywords || [],
          tags: input.seo.tags || [],
          searchSynonyms: input.seo.searchSynonyms || [],
          canonicalUrl: input.seo.canonicalUrl?.trim() || null,
        },
      });
    }

    // FAQs
    if (input.faqs) {
      await tx.productFaq.deleteMany({ where: { productId: product.id } });
      for (let i = 0; i < input.faqs.length; i++) {
        const faq = input.faqs[i];
        if (!faq.question?.trim() || !faq.answer?.trim()) continue;
        await tx.productFaq.create({
          data: {
            productId: product.id,
            question: faq.question.trim(),
            answer: faq.answer.trim(),
            sortOrder: i,
          },
        });
      }
    }

    // Channel Listings
    if (input.channelListings) {
      for (const ch of input.channelListings) {
        const readiness = computeChannelReadiness({
          channel: ch.channel,
          name: input.name,
          description: input.description,
          hasMainImage: Boolean(input.media && input.media.length > 0),
          hasPrice: input.variants.some((v) => v.sellingPrice > 0),
          hasHsn: Boolean(input.hsnCode),
          hasBrand: Boolean(input.brand),
          hasCompliance: Boolean(input.compliance?.manufacturerImporter || input.compliance?.ageWarning),
          hasShippingDims: Boolean(input.shipping?.actualWeightGrams),
          titleOverride: ch.titleOverride,
          priceOverride: ch.priceOverride,
        });

        await tx.channelListing.upsert({
          where: { productId_channel: { productId: product.id, channel: ch.channel } },
          update: {
            externalListingId: ch.externalListingId?.trim() || null,
            titleOverride: ch.titleOverride?.trim() || null,
            descriptionOverride: ch.descriptionOverride?.trim() || null,
            priceOverride: ch.priceOverride ?? null,
            promoPriceOverride: ch.promoPriceOverride ?? null,
            channelCategory: ch.channelCategory?.trim() || null,
            publicationStatus: ch.publicationStatus || ChannelPublicationStatus.DRAFT,
            readinessScore: readiness.score,
            missingFields: readiness.missingFields,
          },
          create: {
            productId: product.id,
            channel: ch.channel,
            externalListingId: ch.externalListingId?.trim() || null,
            titleOverride: ch.titleOverride?.trim() || null,
            descriptionOverride: ch.descriptionOverride?.trim() || null,
            priceOverride: ch.priceOverride ?? null,
            promoPriceOverride: ch.promoPriceOverride ?? null,
            channelCategory: ch.channelCategory?.trim() || null,
            publicationStatus: ch.publicationStatus || ChannelPublicationStatus.DRAFT,
            readinessScore: readiness.score,
            missingFields: readiness.missingFields,
          },
        });
      }
    }

    return product;
  });

  await logAudit({
    entityType: "Product",
    entityId: result.id,
    action: input.id ? "PIM_UPDATE" : "PIM_CREATE",
    newValue: { name: result.name, status: result.status },
    userId: actorId,
  });

  return result;
}

export async function getPimProductFull(productId: string) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      category: true,
      subcategory: true,
      variants: { orderBy: { createdAt: "asc" } },
      media: { orderBy: { sortOrder: "asc" } },
      images: { orderBy: { sortOrder: "asc" } },
      compliance: true,
      shippingProfile: true,
      seo: true,
      faqs: { orderBy: { sortOrder: "asc" } },
      channelListings: true,
    },
  });

  if (!product) {
    throw new NotFoundError("Product", productId);
  }
  return product;
}

export async function duplicatePimProduct(productId: string, actorId: string) {
  const src = await getPimProductFull(productId);
  const suffix = Date.now().toString(36).slice(-4).toUpperCase();

  return upsertPimProduct(
    {
      name: `${src.name} (Copy)`,
      categoryId: src.categoryId,
      subcategoryId: src.subcategoryId,
      brand: src.brand,
      manufacturer: src.manufacturer,
      modelNumber: src.modelNumber,
      productType: src.productType,
      shortDescription: src.shortDescription,
      description: src.description,
      highlights: src.highlights,
      targetAgeGroup: src.targetAgeGroup,
      genderSuitability: src.genderSuitability,
      countryOfOrigin: src.countryOfOrigin,
      status: PimProductStatus.DRAFT,
      isStem: src.isStem,
      developmentalSkills: src.developmentalSkills,
      material: src.material,
      boxContents: src.boxContents,
      warrantySummary: src.warrantySummary,
      hsnCode: src.hsnCode,
      gstRate: Number(src.gstRate),
      gstIncluded: Boolean(src.gstIncluded),
      dynamicAttributes: (src.dynamicAttributes as Record<string, unknown>) || {},
      variants: src.variants.map((v, idx) => ({
        sku: `${v.sku}-COPY-${suffix}-${idx + 1}`,
        variantName: v.variantName,
        color: v.color,
        sizeOrStyle: v.sizeOrStyle,
        packCount: v.packCount,
        mrp: v.mrp ? Number(v.mrp) : null,
        sellingPrice: Number(v.sellingPrice),
        costPrice: Number(v.costPrice),
        availableQuantity: 0,
      })),
      media: src.media.map((m) => ({
        mediaType: m.mediaType,
        url: m.url,
        altText: m.altText,
        sortOrder: m.sortOrder,
        isPrimary: m.isPrimary,
      })),
    },
    actorId
  );
}

export async function archivePimProduct(productId: string, actorId: string) {
  const updated = await prisma.$transaction(async (tx) => {
    const prod = await tx.product.update({
      where: { id: productId },
      data: {
        status: PimProductStatus.ARCHIVED,
        isActive: false,
        deletedAt: new Date(),
      },
    });
    await tx.productVariant.updateMany({
      where: { productId },
      data: { isActive: false },
    });
    return prod;
  });
  await logAudit({
    entityType: "Product",
    entityId: productId,
    action: "PIM_ARCHIVE",
    userId: actorId,
  });
  return updated;
}
