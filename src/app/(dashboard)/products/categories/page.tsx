import { requireAdmin } from "@/lib/auth";
import {
  getEffectiveCategoryAttributes,
  getPimCategoriesTree,
} from "@/services/pim-category.service";
import { CategorySchemaManager } from "@/components/products/category-schema-manager";

export const dynamic = "force-dynamic";

export default async function PimCategoriesPage() {
  await requireAdmin();
  const categories = await getPimCategoriesTree();
  const firstId = categories[0]?.id || "";
  const firstAttrs = firstId
    ? await getEffectiveCategoryAttributes(firstId).catch(() => [])
    : [];

  return (
    <div className="p-4 sm:p-6">
      <CategorySchemaManager
        initialCategories={categories}
        initialCategoryId={firstId}
        initialAttributes={firstAttrs.map((a) => ({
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
        }))}
      />
    </div>
  );
}
