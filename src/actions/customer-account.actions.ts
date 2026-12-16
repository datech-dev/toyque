"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth";
import {
  getCustomerProfile,
  updateCustomerProfile,
  listCustomerChildren,
  createCustomerChild,
  updateCustomerChild,
  deleteCustomerChild,
} from "@/services/customer-account.service";
import type {
  CustomerProfileUpdateInput,
  CustomerChildInput,
} from "@/lib/validations/customer-account";

export async function getCustomerProfileAction() {
  try {
    const user = await requireAuth();
    const profile = await getCustomerProfile(user.id);
    return { success: true, data: profile };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load profile.",
    };
  }
}

export async function updateCustomerProfileAction(
  input: CustomerProfileUpdateInput
) {
  try {
    const user = await requireAuth();
    const updated = await updateCustomerProfile(user.id, input);
    revalidatePath("/account");
    return { success: true, data: updated };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update profile.",
    };
  }
}

export async function listCustomerChildrenAction() {
  try {
    const user = await requireAuth();
    const children = await listCustomerChildren(user.id);
    return { success: true, data: children };
  } catch (err: unknown) {
    return {
      success: false,
      data: [],
      error: err instanceof Error ? err.message : "Failed to load child profiles.",
    };
  }
}

export async function createCustomerChildAction(input: CustomerChildInput) {
  try {
    const user = await requireAuth();
    const child = await createCustomerChild(user.id, input);
    revalidatePath("/account");
    return { success: true, data: child };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to add child profile.",
    };
  }
}

export async function updateCustomerChildAction(
  childId: string,
  input: CustomerChildInput
) {
  try {
    const user = await requireAuth();
    const child = await updateCustomerChild(user.id, childId, input);
    revalidatePath("/account");
    return { success: true, data: child };
  } catch (err: unknown) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to update child profile.",
    };
  }
}

export async function deleteCustomerChildAction(childId: string) {
  try {
    const user = await requireAuth();
    await deleteCustomerChild(user.id, childId);
    revalidatePath("/account");
    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to delete child profile.",
    };
  }
}
