"use client";

import { useState } from "react";
import { Star, CheckCircle2, Loader2, MessageSquarePlus } from "lucide-react";
import { submitProductReviewAction } from "@/actions/review.actions";
import { toast } from "sonner";

export interface ReviewItem {
  id: string;
  reviewerName: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: Date | string;
}

interface ProductReviewsSectionProps {
  productId: string;
  productName: string;
  reviews: ReviewItem[];
  averageRating: number;
  reviewCount: number;
}

export function ProductReviewsSection({
  productId,
  productName,
  reviews: initialReviews,
  averageRating,
  reviewCount,
}: ProductReviewsSectionProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [showForm, setShowForm] = useState(false);
  const [reviewerName, setReviewerName] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewerName.trim() || comment.trim().length < 5) {
      toast.error("Please enter your name and a review of at least 5 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitProductReviewAction({
        productId,
        reviewerName: reviewerName.trim(),
        rating,
        title: title.trim() || undefined,
        comment: comment.trim(),
      });
      if (!res.success || !res.data) {
        toast.error(res.error || "Could not submit review.");
        return;
      }
      if (res.autoApproved) {
        setReviews((prev) => [res.data as ReviewItem, ...prev]);
        toast.success("Thank you! Your verified review is now live.");
      } else {
        toast.success("Thank you! Your review has been submitted for moderation.");
      }
      setReviewerName("");
      setTitle("");
      setComment("");
      setRating(5);
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-14 pt-10 border-t border-[#EAE4DC]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-heading text-xl sm:text-2xl font-semibold text-[#202321]">
            Customer Reviews &amp; Ratings
          </h2>
          <div className="flex items-center gap-2 mt-1 text-xs text-slate-600">
            <div className="flex items-center gap-0.5 text-[#D4AF37]">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-4 h-4 ${
                    star <= Math.round(averageRating) ? "fill-[#D4AF37]" : "text-slate-300"
                  }`}
                />
              ))}
            </div>
            <span className="font-bold text-[#202321]">
              {reviewCount > 0 ? `${averageRating.toFixed(1)} / 5` : "No ratings yet"}
            </span>
            <span>({reviewCount} {reviewCount === 1 ? "review" : "reviews"})</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#202321] text-white text-xs font-semibold uppercase tracking-wider hover:bg-black transition-colors self-start"
        >
          <MessageSquarePlus className="w-4 h-4 text-[#D4AF37]" />
          <span>{showForm ? "Close Review Form" : "Write a Review"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white p-5 rounded-2xl border border-[#EAE4DC] mb-8 space-y-4 max-w-2xl"
        >
          <p className="text-xs font-medium text-slate-600">
            Reviewing <strong className="text-[#202321]">{productName}</strong>
          </p>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#202321]">Your Rating:</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-0.5"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= rating ? "fill-[#D4AF37] text-[#D4AF37]" : "text-slate-300"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input
              type="text"
              required
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Your Name *"
              className="bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg px-3 py-2 text-[#202321] outline-none focus:border-[#B38B45]"
            />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Review Headline (optional)"
              className="bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg px-3 py-2 text-[#202321] outline-none focus:border-[#B38B45]"
            />
          </div>

          <textarea
            rows={3}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share how your child liked this toy, build quality, and play value..."
            className="w-full bg-[#FAF8F5] border border-[#EAE4DC] rounded-lg px-3 py-2 text-xs text-[#202321] outline-none focus:border-[#B38B45]"
          />

          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2.5 rounded-xl bg-[#202321] text-white text-xs font-semibold uppercase tracking-wider hover:bg-black disabled:opacity-50 inline-flex items-center gap-2"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Submit Review</span>
          </button>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="text-xs text-slate-500 bg-white p-6 rounded-2xl border border-[#EAE4DC]">
          Be the first parent or gift buyer to review this product.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-white p-5 rounded-2xl border border-[#EAE4DC] space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 text-[#D4AF37]">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        s <= rev.rating ? "fill-[#D4AF37]" : "text-slate-300"
                      }`}
                    />
                  ))}
                </div>
                {rev.isVerifiedPurchase && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" /> Verified Buyer
                  </span>
                )}
              </div>
              {rev.title && (
                <h3 className="text-xs font-bold text-[#202321]">{rev.title}</h3>
              )}
              <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
              <div className="text-[11px] text-slate-400 pt-1">
                {rev.reviewerName} ·{" "}
                {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
