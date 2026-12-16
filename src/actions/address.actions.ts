"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import {
  listCustomerAddresses,
  createCustomerAddress,
  updateCustomerAddress,
  deleteCustomerAddress,
  setDefaultCustomerAddress,
} from "@/services/customer-account.service";
import type { StructuredAddressInput } from "@/lib/validations/customer-account";

export type AddressInput = Partial<StructuredAddressInput> & {
  recipientName: string;
  city: string;
  state: string;
  pincode: string;
  phone?: string;
  line1?: string;
  line2?: string;
  isDefault?: boolean;
};

function toStructuredAddressInput(input: AddressInput): StructuredAddressInput {
  const legacyLine1 = input.line1?.trim() || "";
  const legacyLine2 = input.line2?.trim() || "";

  return {
    recipientName: input.recipientName,
    mobileNumber: input.mobileNumber || input.phone || "",
    alternateMobileNumber: input.alternateMobileNumber ?? null,
    houseFlatNumber: input.houseFlatNumber || legacyLine1 || "N/A",
    buildingName: input.buildingName ?? null,
    street: input.street || legacyLine1 || "Main Street",
    locality: input.locality || legacyLine2 || input.city || "Local Area",
    landmark: input.landmark ?? null,
    addressInstructions: input.addressInstructions ?? null,
    pincode: input.pincode,
    city: input.city,
    district: input.district || input.city,
    state: input.state,
    country: input.country || "India",
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    addressType: input.addressType || "HOME",
    customAddressLabel: input.customAddressLabel ?? null,
    isDefault: input.isDefault ?? false,
  };
}

export async function getSavedAddressesAction() {
  try {
    const user = await requireAuth();
    const addresses = await listCustomerAddresses(user.id);
    return { success: true, addresses, data: addresses };
  } catch (err: unknown) {
    return {
      success: false,
      addresses: [],
      data: [],
      error: err instanceof Error ? err.message : "Authentication required",
    };
  }
}

export async function createSavedAddressAction(input: AddressInput) {
  try {
    const user = await requireAuth();
    const newAddress = await createCustomerAddress(
      user.id,
      toStructuredAddressInput(input)
    );
    revalidatePath("/account");
    revalidatePath("/checkout");
    return { success: true, address: newAddress };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save address.",
    };
  }
}

export async function updateSavedAddressAction(
  addressId: string,
  input: AddressInput
) {
  try {
    const user = await requireAuth();
    const updatedAddress = await updateCustomerAddress(
      user.id,
      addressId,
      toStructuredAddressInput(input)
    );
    revalidatePath("/account");
    revalidatePath("/checkout");
    return { success: true, address: updatedAddress };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update address.",
    };
  }
}

export async function deleteSavedAddressAction(addressId: string) {
  try {
    const user = await requireAuth();
    await deleteCustomerAddress(user.id, addressId);
    revalidatePath("/account");
    revalidatePath("/checkout");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete address.",
    };
  }
}

export async function setDefaultAddressAction(addressId: string) {
  try {
    const user = await requireAuth();
    const address = await setDefaultCustomerAddress(user.id, addressId);
    revalidatePath("/account");
    revalidatePath("/checkout");
    return { success: true, address };
  } catch (err: unknown) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to update default address.",
    };
  }
}
