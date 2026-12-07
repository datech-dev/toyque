import { prisma } from "@/lib/prisma";
import { AttributeDataType, Prisma } from "@prisma/client";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { TOY_CATEGORY_SCHEMAS } from "@/lib/pim/default-category-schemas";

export interface EffectiveAttributeDef {
  id: string;
  categoryId: string;
  inheritedFromCategoryName?: string;
  code: string;
  name: string;
  label: string;
  dataType: AttributeDataType;
  isRequired: boolean;
  validationRules: Record<string, unknown> | null;
  unit: string | null;
  allowedValues: string[] | null;
  isFilterable: boolean;
  isSearchable: boolean;
  isVisibleOnStorefront: boolean;
  displayOrder: number;
  schemaVersion: number;
}

export interface AttributeValidationIssue {
  code: string;
  label: string;
  message: string;
}

/**
 * Pure dynamic attribute validator (used by both UI/API and Excel bulk import).
 */
export function validateDynamicAttributes(
  definitions: EffectiveAttributeDef[],
  values: Record<string, unknown>
): { valid: boolean; errors: AttributeValidationIssue[]; normalized: Record<string, unknown> } {
  const errors: AttributeValidationIssue[] = [];
  const normalized: Record<string, unknown> = {};

  for (const def of definitions) {
    const raw = values[def.code];
    const isEmpty =
      raw === undefined ||
      raw === null ||
      raw === "" ||
      (Array.isArray(raw) && raw.length === 0);

    if (def.isRequired && isEmpty) {
      errors.push({
        code: def.code,
        label: def.label,
        message: `${def.label} is required for this category.`,
      });
      continue;
    }

    if (isEmpty) continue;

    switch (def.dataType) {
      case AttributeDataType.NUMBER: {
        const num = Number(raw);
        if (!Number.isInteger(num)) {
          errors.push({
            code: def.code,
            label: def.label,
            message: `${def.label} must be a whole number.`,
          });
        } else {
          normalized[def.code] = num;
        }
        break;
      }
      case AttributeDataType.DECIMAL:
      case AttributeDataType.MEASUREMENT: {
        const num = Number(raw);
        if (Number.isNaN(num)) {
          errors.push({
            code: def.code,
            label: def.label,
            message: `${def.label} must be a valid numeric value.`,
          });
        } else {
          normalized[def.code] = num;
        }
        break;
      }
      case AttributeDataType.BOOLEAN: {
        if (typeof raw === "boolean") {
          normalized[def.code] = raw;
        } else if (typeof raw === "string") {
          const lower = raw.trim().toLowerCase();
          if (["true", "yes", "1"].includes(lower)) normalized[def.code] = true;
          else if (["false", "no", "0"].includes(lower)) normalized[def.code] = false;
          else {
            errors.push({
              code: def.code,
              label: def.label,
              message: `${def.label} must be true/false or Yes/No.`,
            });
          }
        } else {
          errors.push({
            code: def.code,
            label: def.label,
            message: `${def.label} must be a boolean.`,
          });
        }
        break;
      }
      case AttributeDataType.DROPDOWN: {
        const str = String(raw).trim();
        if (def.allowedValues && def.allowedValues.length > 0 && !def.allowedValues.includes(str)) {
          errors.push({
            code: def.code,
            label: def.label,
            message: `${def.label} value "${str}" is not in allowed values (${def.allowedValues.join(", ")}).`,
          });
        } else {
          normalized[def.code] = str;
        }
        break;
      }
      case AttributeDataType.MULTI_SELECT: {
        const list = Array.isArray(raw)
          ? raw.map((v) => String(v).trim()).filter(Boolean)
          : String(raw)
              .split(",")
              .map((v) => v.trim())
              .filter(Boolean);
        if (def.allowedValues && def.allowedValues.length > 0) {
          const invalid = list.filter((item) => !def.allowedValues!.includes(item));
          if (invalid.length > 0) {
            errors.push({
              code: def.code,
              label: def.label,
              message: `${def.label} contains invalid option(s): ${invalid.join(", ")}.`,
            });
            break;
          }
        }
        normalized[def.code] = list;
        break;
      }
      case AttributeDataType.URL:
      case AttributeDataType.DOCUMENT: {
        const str = String(raw).trim();
        if (!str.startsWith("http://") && !str.startsWith("https://") && !str.startsWith("/")) {
          errors.push({
            code: def.code,
            label: def.label,
            message: `${def.label} must be a valid URL or path.`,
          });
        } else {
          normalized[def.code] = str;
        }
        break;
      }
      case AttributeDataType.DATE: {
        const d = new Date(String(raw));
        if (Number.isNaN(d.getTime())) {
          errors.push({
            code: def.code,
            label: def.label,
            message: `${def.label} must be a valid date (YYYY-MM-DD).`,
          });
        } else {
          normalized[def.code] = d.toISOString().slice(0, 10);
        }
        break;
      }
      default: {
        normalized[def.code] = String(raw).trim();
        break;
      }
    }
  }

  return { valid: errors.length === 0, errors, normalized };
}

/**
 * Fetch hierarchical category list with counts and schema metadata.
 */
export async function getPimCategoriesTree() {
  const categories = await prisma.productCategory.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      parent: { select: { id: true, name: true, code: true } },
      _count: {
        select: {
          products: true,
          attributeDefinitions: true,
        },
      },
    },
  });

  return categories;
}

/**
 * Resolve effective attributes for a category, inheriting from parent chain.
 * Child attributes with the same `code` override parent definitions.
 */
export async function getEffectiveCategoryAttributes(
  categoryId: string
): Promise<EffectiveAttributeDef[]> {
  const chain: Array<{
    id: string;
    name: string;
    parentId: string | null;
    attributeDefinitions: any[];
  }> = [];

  let currentId: string | null = categoryId;
  const visited = new Set<string>();

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const cat: {
      id: string;
      name: string;
      parentId: string | null;
      attributeDefinitions: any[];
    } | null = await prisma.productCategory.findUnique({
      where: { id: currentId },
      select: {
        id: true,
        name: true,
        parentId: true,
        attributeDefinitions: {
          orderBy: { displayOrder: "asc" },
        },
      },
    });
    if (!cat) break;
    chain.unshift(cat); // Root ancestor first
    currentId = cat.parentId;
  }

  if (chain.length === 0) {
    throw new NotFoundError("ProductCategory", categoryId);
  }

  const merged = new Map<string, EffectiveAttributeDef>();
  for (const cat of chain) {
    const isInherited = cat.id !== categoryId;
    for (const attr of cat.attributeDefinitions) {
      merged.set(attr.code, {
        id: attr.id,
        categoryId: attr.categoryId,
        inheritedFromCategoryName: isInherited ? cat.name : undefined,
        code: attr.code,
        name: attr.name,
        label: attr.label,
        dataType: attr.dataType,
        isRequired: attr.isRequired,
        validationRules: (attr.validationRules as Record<string, unknown> | null) ?? null,
        unit: attr.unit,
        allowedValues: Array.isArray(attr.allowedValues)
          ? (attr.allowedValues as string[])
          : null,
        isFilterable: attr.isFilterable,
        isSearchable: attr.isSearchable,
        isVisibleOnStorefront: attr.isVisibleOnStorefront,
        displayOrder: attr.displayOrder,
        schemaVersion: attr.schemaVersion,
      });
    }
  }

  return Array.from(merged.values()).sort((a, b) => a.displayOrder - b.displayOrder);
}

export async function createPimCategory(input: {
  name: string;
  code?: string;
  description?: string;
  parentId?: string | null;
}) {
  const cleanName = input.name.trim();
  if (!cleanName) throw new ValidationError("Category name is required.");

  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const code = (
    input.code?.trim() ||
    cleanName
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/(^_|_$)/g, "")
  ).slice(0, 40);

  const count = await prisma.productCategory.count();
  return prisma.productCategory.create({
    data: {
      name: cleanName,
      slug,
      code,
      description: input.description?.trim() || null,
      parentId: input.parentId || null,
      sortOrder: count,
      isActive: true,
    },
  });
}

export async function upsertCategoryAttributeSchema(
  categoryId: string,
  attributes: Array<{
    code: string;
    name: string;
    label: string;
    dataType: AttributeDataType;
    isRequired?: boolean;
    unit?: string | null;
    allowedValues?: string[] | null;
    isFilterable?: boolean;
    isSearchable?: boolean;
    isVisibleOnStorefront?: boolean;
    displayOrder?: number;
  }>
) {
  const category = await prisma.productCategory.findUnique({
    where: { id: categoryId },
  });
  if (!category) throw new NotFoundError("ProductCategory", categoryId);

  const nextVersion = category.schemaVersion + 1;

  return prisma.$transaction(async (tx) => {
    const keepCodes = attributes.map((a) => a.code.trim().toLowerCase());

    await tx.categoryAttributeDefinition.deleteMany({
      where: {
        categoryId,
        code: { notIn: keepCodes },
      },
    });

    for (let i = 0; i < attributes.length; i++) {
      const attr = attributes[i];
      const normalizedCode = attr.code.trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_");
      await tx.categoryAttributeDefinition.upsert({
        where: { categoryId_code: { categoryId, code: normalizedCode } },
        update: {
          name: attr.name.trim(),
          label: attr.label.trim(),
          dataType: attr.dataType,
          isRequired: Boolean(attr.isRequired),
          unit: attr.unit?.trim() || null,
          allowedValues: attr.allowedValues
            ? (attr.allowedValues as Prisma.InputJsonValue)
            : Prisma.DbNull,
          isFilterable: Boolean(attr.isFilterable),
          isSearchable: Boolean(attr.isSearchable),
          isVisibleOnStorefront: attr.isVisibleOnStorefront !== false,
          displayOrder: attr.displayOrder ?? i + 1,
          schemaVersion: nextVersion,
        },
        create: {
          categoryId,
          code: normalizedCode,
          name: attr.name.trim(),
          label: attr.label.trim(),
          dataType: attr.dataType,
          isRequired: Boolean(attr.isRequired),
          unit: attr.unit?.trim() || null,
          allowedValues: attr.allowedValues
            ? (attr.allowedValues as Prisma.InputJsonValue)
            : Prisma.DbNull,
          isFilterable: Boolean(attr.isFilterable),
          isSearchable: Boolean(attr.isSearchable),
          isVisibleOnStorefront: attr.isVisibleOnStorefront !== false,
          displayOrder: attr.displayOrder ?? i + 1,
          schemaVersion: nextVersion,
        },
      });
    }

    await tx.productCategory.update({
      where: { id: categoryId },
      data: { schemaVersion: nextVersion },
    });

    return getEffectiveCategoryAttributes(categoryId);
  });
}

/**
 * Idempotently seed the 10 standard toy category schemas.
 */
export async function seedDefaultToyCategorySchemas() {
  for (let idx = 0; idx < TOY_CATEGORY_SCHEMAS.length; idx++) {
    const schema = TOY_CATEGORY_SCHEMAS[idx];
    const cat = await prisma.productCategory.upsert({
      where: { slug: schema.slug },
      update: {
        code: schema.code,
        description: schema.description,
      },
      create: {
        code: schema.code,
        name: schema.name,
        slug: schema.slug,
        description: schema.description,
        sortOrder: idx,
        isActive: true,
      },
    });

    for (const attr of schema.attributes) {
      await prisma.categoryAttributeDefinition.upsert({
        where: { categoryId_code: { categoryId: cat.id, code: attr.code } },
        update: {
          name: attr.name,
          label: attr.label,
          dataType: attr.dataType,
          isRequired: Boolean(attr.isRequired),
          unit: attr.unit || null,
          allowedValues: attr.allowedValues
            ? (attr.allowedValues as Prisma.InputJsonValue)
            : Prisma.DbNull,
          isFilterable: Boolean(attr.isFilterable),
          isSearchable: Boolean(attr.isSearchable),
          isVisibleOnStorefront: attr.isVisibleOnStorefront !== false,
          displayOrder: attr.displayOrder,
        },
        create: {
          categoryId: cat.id,
          code: attr.code,
          name: attr.name,
          label: attr.label,
          dataType: attr.dataType,
          isRequired: Boolean(attr.isRequired),
          unit: attr.unit || null,
          allowedValues: attr.allowedValues
            ? (attr.allowedValues as Prisma.InputJsonValue)
            : Prisma.DbNull,
          isFilterable: Boolean(attr.isFilterable),
          isSearchable: Boolean(attr.isSearchable),
          isVisibleOnStorefront: attr.isVisibleOnStorefront !== false,
          displayOrder: attr.displayOrder,
        },
      });
    }
  }
}
