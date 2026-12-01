"use server";

import { revalidatePath } from "next/cache";
import {
  generateMissingBarcodes,
  lookupVariantByBarcode,
  getBarcodePrintData,
  BarcodeGenerationResult,
  BarcodePrintLabel,
} from "@/services/barcode.service";

/**
 * Bulk action to generate missing barcodes for all variants.
 * Preserves existing valid barcodes.
 */
export async function bulkGenerateBarcodesAction(): Promise<BarcodeGenerationResult> {
  const result = await generateMissingBarcodes();
  revalidatePath("/barcode-labels");
  revalidatePath("/products");
  revalidatePath("/inventory");
  return result;
}

/**
 * Scanner lookup action for POS and Scan-to-Pack
 */
export async function lookupBarcodeAction(barcodeOrSku: string) {
  return await lookupVariantByBarcode(barcodeOrSku);
}

/**
 * Catalogue search for manual item selection in POS
 */
export async function searchCatalogueAction(query: string) {
  const { searchVariantsForPos } = await import("@/services/barcode.service");
  return await searchVariantsForPos(query);
}

/**
 * Action to fetch print data with Code 128 SVGs for selected variants
 */
export async function fetchBarcodePrintDataAction(
  selections: Array<{ variantId: string; quantity: number }>,
  options?: { barcodeHeight?: number; moduleWidth?: number }
): Promise<BarcodePrintLabel[]> {
  return await getBarcodePrintData(selections, options);
}
