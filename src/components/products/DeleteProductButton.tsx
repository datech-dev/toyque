"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { deleteProductAction } from "@/actions/product.actions";

interface DeleteProductButtonProps {
  productId: string;
  productName: string;
  variant?: "icon" | "card";
}

export function DeleteProductButton({
  productId,
  productName,
  variant = "card",
}: DeleteProductButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteProductAction(productId);
      if (res.success) {
        toast.success(`"${productName}" deleted`);
        setConfirmOpen(false);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to delete product");
      }
    });
  };

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={isPending}
          className="p-1.5 text-[#555] hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer disabled:opacity-50"
          title="Delete Product"
          aria-label={`Delete ${productName}`}
        >
          {isPending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={isPending}
          className="inline-flex items-center justify-center gap-1 h-7 px-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
          title="Delete Product"
          aria-label={`Delete ${productName}`}
        >
          {isPending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
        </button>
      )}

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-[#EAE4DC] shadow-xl max-w-sm w-full p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-[#202321]">Delete Product?</h3>
              <p className="text-xs text-[#666] leading-relaxed">
                Are you sure you want to delete <strong className="text-[#202321]">{productName}</strong>? It will be removed from the storefront and active catalog.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={isPending}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-[#EAE4DC] text-[#555] hover:bg-[#FAF8F5] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isPending ? "Deleting..." : "Delete"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
