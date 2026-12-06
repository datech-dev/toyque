"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Menu as MenuIcon,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  RotateCcw,
} from "lucide-react";
import { updateBusinessSettingsAction } from "@/actions/settings.actions";
import {
  DEFAULT_MAIN_MENU,
  MainMenuItem,
  parseMainMenu,
} from "@/lib/storefront-menu";

interface MainMenuSettingsFormProps {
  initialSettings: Record<string, string>;
}

export function MainMenuSettingsForm({ initialSettings }: MainMenuSettingsFormProps) {
  const router = useRouter();
  const [items, setItems] = useState<MainMenuItem[]>(() =>
    parseMainMenu(initialSettings.storefront_main_menu)
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleUpdateItem = (
    index: number,
    field: keyof MainMenuItem,
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, { label: "New Link", href: "/shop" }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMove = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const handleReset = () => {
    setItems(DEFAULT_MAIN_MENU);
    toast.info("Reset to default menu items. Click Save Menu to apply.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = items
      .map((i) => ({ label: i.label.trim(), href: i.href.trim() }))
      .filter((i) => i.label.length > 0 && i.href.length > 0);

    if (cleaned.length === 0) {
      toast.error("Please keep at least one menu item.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await updateBusinessSettingsAction({
        storefront_main_menu: JSON.stringify(cleaned),
      });
      if (res.success) {
        setItems(cleaned);
        toast.success("Home page main menu updated!");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to update main menu");
      }
    } catch {
      toast.error("Error saving main menu");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-card text-card-foreground p-6 rounded-xl border border-border/60 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="text-base font-bold font-heading text-foreground flex items-center gap-2">
            <MenuIcon className="w-5 h-5 text-primary" />
            Home Page Main Menu
          </h2>
          <p className="text-xs text-muted-foreground">
            Customize, reorder, add, or remove navigation links shown in the storefront header.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 border border-border rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default</span>
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="px-4 py-2 bg-primary text-primary-foreground text-xs font-medium rounded-lg hover:bg-primary/90 transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? "Saving..." : "Save Menu"}</span>
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl border border-border/70 bg-background/60"
          >
            <div className="sm:col-span-4">
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Menu Label
              </label>
              <input
                type="text"
                value={item.label}
                onChange={(e) => handleUpdateItem(idx, "label", e.target.value)}
                placeholder="e.g. Kids' Toys"
                required
                className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-xs font-medium"
              />
            </div>

            <div className="sm:col-span-6">
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                Link URL (href)
              </label>
              <input
                type="text"
                value={item.href}
                onChange={(e) => handleUpdateItem(idx, "href", e.target.value)}
                placeholder="e.g. /shop?category=kids-toys"
                required
                className="w-full px-3 py-1.5 rounded-lg border border-border bg-background font-mono text-xs"
              />
            </div>

            <div className="sm:col-span-2 flex items-end justify-end gap-1 pt-2 sm:pt-4">
              <button
                type="button"
                onClick={() => handleMove(idx, "up")}
                disabled={idx === 0}
                className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/40 disabled:opacity-30 cursor-pointer"
                title="Move Up"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleMove(idx, "down")}
                disabled={idx === items.length - 1}
                className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted/40 disabled:opacity-30 cursor-pointer"
                title="Move Down"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleRemoveItem(idx)}
                className="p-1.5 rounded-lg border border-border text-rose-600 hover:bg-rose-50 cursor-pointer"
                title="Remove Link"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleAddItem}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-dashed border-border text-xs font-semibold text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Menu Item</span>
        </button>

        <p className="text-[11px] text-muted-foreground">
          Tip: Use paths like <code className="font-mono">/shop</code>,{" "}
          <code className="font-mono">/shop?category=kids-toys</code>, or{" "}
          <code className="font-mono">/contact</code>.
        </p>
      </div>
    </form>
  );
}
