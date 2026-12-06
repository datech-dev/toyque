"use server";

import { revalidatePath } from "next/cache";
import { ReviewStatus } from "@prisma/client";
import { auth, requireAdmin } from "@/lib/auth";
import {
  listReviewsForModeration,
  moderateReview,
  submitProductReview,
} from "@/services/review.service";

export async function submitProductReviewAction(input: {
  productId: string;
  reviewerName: string;
  rating: number;
  title?: string;
  comment: string;
}) {
  try {
    const session = await auth();
    const reviewerEmail = session?.user?.email || null;
    const created = await submitProductReview({
      ...input,
      reviewerEmail,
    });
    revalidatePath(`/product/${input.productId}`);
    return {
      success: true,
      data: created,
      autoApproved: created.status === ReviewStatus.APPROVED,
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to submit review.",
    };
  }
}

export async function getAdminReviewsAction(status?: ReviewStatus) {
  try {
    await requireAdmin();
    const reviews = await listReviewsForModeration(status);
    return { success: true, data: reviews };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to fetch reviews.",
    };
  }
}

export async function moderateAdminReviewAction(
  reviewId: string,
  status: ReviewStatus
) {
  try {
    await requireAdmin();
    const updated = await moderateReview(reviewId, status);
    revalidatePath(`/product/${updated.productId}`);
    revalidatePath("/products");
    return { success: true, data: updated };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to moderate review.",
    };
  }
}
