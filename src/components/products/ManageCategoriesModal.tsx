"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FolderCog, Trash2, Plus, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createCategoryAction, deleteCategoryAction } from "@/actions/product.actions";

export interface ManageCategoryItem {
  id: string;
  name: string;
  _count?: { products: number };
}

interface ManageCategoriesModalProps {
  categories: ManageCategoryItem[];
}

export function ManageCategoriesModal({ categories }: ManageCategoriesModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (trimmed.length < 2) {
      toast.error("Category name must be at least 2 characters.");
      return;
    }
    startTransition(async () => {
      const res = await createCategoryAction(trimmed);
      if (res.success) {
        toast.success(`Category "${trimmed}" created`);
        setNewName("");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to create category");
      }
    });
  };

  const handleDelete = (cat: ManageCategoryItem) => {
    const productCount = cat._count?.products ?? 0;
    if (productCount > 0) {
      toast.error(
        `Cannot delete "${cat.name}" because it has ${productCount} active product(s). Delete or move them first.`
      );
      return;
    }
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;

    setDeletingId(cat.id);
    startTransition(async () => {
      const res = await deleteCategoryAction(cat.id);
      setDeletingId(null);
      if (res.success) {
        toast.success(`Category "${cat.name}" deleted`);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to delete category");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 ml-1.5 rounded-lg text-xs font-medium text-[#555] hover:text-[#202321] hover:bg-[#FAF4E7] border border-[#EAE4DC] bg-white transition-colors cursor-pointer"
        title="Manage Categories (Add or Delete)"
      >
        <FolderCog className="w-3.5 h-3.5 text-[#B38B45]" />
        <span className="hidden sm:inline">Manage</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-[#EAE4DC] shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAE4DC] bg-[#FAF8F5]">
              <div>
                <h3 className="text-sm font-bold text-[#202321]">Manage Categories</h3>
                <p className="text-[11px] text-[#777]">
                  Add new categories or delete empty categories
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-[#666] hover:text-[#202321] hover:bg-white cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Add Category Form */}
              <form onSubmit={handleCreate} className="flex gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="New category name..."
                  className="flex-1 px-3 py-2 text-xs bg-[#FAF8F5] border border-[#EAE4DC] rounded-xl text-[#202321] focus:outline-none focus:ring-1 focus:ring-[#B38B45]"
                />
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#202321] text-white hover:bg-[#333] cursor-pointer disabled:opacity-50"
                >
                  {isPending && !deletingId ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>Add</span>
                </button>
              </form>

              {/* Category List */}
              <div className="max-h-72 overflow-y-auto divide-y divide-[#EAE4DC]/70 border border-[#EAE4DC] rounded-xl">
                {categories.length === 0 ? (
                  <p className="p-4 text-xs text-center text-[#777]">No categories found.</p>
                ) : (
                  categories.map((cat) => {
                    const count = cat._count?.products ?? 0;
                    const isDeleting = deletingId === cat.id;

                    return (
                      <div
                        key={cat.id}
                        className="flex items-center justify-between px-3.5 py-2.5 text-xs hover:bg-[#FAF8F5]"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#202321] truncate">{cat.name}</p>
                          <p className="text-[11px] text-[#777]">
                            {count} {count === 1 ? "product" : "products"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          disabled={isPending}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                            count > 0
                              ? "text-[#BBB] hover:text-rose-500 hover:bg-rose-50"
                              : "text-rose-600 hover:bg-rose-50"
                          }`}
                          title={
                            count > 0
                              ? "Remove or reassign active products before deleting"
                              : `Delete ${cat.name}`
                          }
                          aria-label={`Delete ${cat.name}`}
                        >
                          {isDeleting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
