import { prisma } from "@/lib/prisma";
import { ReviewStatus } from "@prisma/client";
import { NotFoundError, ValidationError } from "@/lib/errors";

export interface SubmitReviewInput {
  productId: string;
  reviewerName: string;
  reviewerEmail?: string | null;
  rating: number;
  title?: string | null;
  comment: string;
}

export async function getApprovedProductReviews(productId: string) {
  const reviews = await prisma.productReview.findMany({
    where: { productId, status: ReviewStatus.APPROVED },
    orderBy: { createdAt: "desc" },
  });

  const count = reviews.length;
  const averageRating =
    count > 0
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / count) * 10) / 10
      : 0;

  return { reviews, count, averageRating };
}

export async function submitProductReview(input: SubmitReviewInput) {
  if (input.rating < 1 || input.rating > 5 || !Number.isInteger(input.rating)) {
    throw new ValidationError("Rating must be a whole number between 1 and 5.");
  }
  if (!input.comment || input.comment.trim().length < 5) {
    throw new ValidationError("Review comment must be at least 5 characters.");
  }

  const product = await prisma.product.findUnique({
    where: { id: input.productId },
    select: { id: true },
  });
  if (!product) {
    throw new NotFoundError("Product", input.productId);
  }

  // Check if reviewerEmail belongs to a customer with a DELIVERED order containing this product
  let isVerifiedPurchase = false;
  const normalizedEmail = input.reviewerEmail?.trim().toLowerCase() || null;
  if (normalizedEmail) {
    const deliveredMatch = await prisma.order.findFirst({
      where: {
        status: "DELIVERED",
        customer: { email: normalizedEmail },
        items: { some: { variant: { productId: input.productId } } },
      },
      select: { id: true },
    });
    isVerifiedPurchase = Boolean(deliveredMatch);
  }

  return prisma.productReview.create({
    data: {
      productId: input.productId,
      reviewerName: input.reviewerName.trim(),
      reviewerEmail: normalizedEmail,
      rating: input.rating,
      title: input.title?.trim() || null,
      comment: input.comment.trim(),
      isVerifiedPurchase,
      status: isVerifiedPurchase ? ReviewStatus.APPROVED : ReviewStatus.PENDING,
    },
  });
}

export async function listReviewsForModeration(status?: ReviewStatus) {
  return prisma.productReview.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      product: { select: { id: true, name: true, slug: true } },
    },
  });
}

export async function moderateReview(reviewId: string, status: ReviewStatus) {
  return prisma.productReview.update({
    where: { id: reviewId },
    data: { status },
  });
}
