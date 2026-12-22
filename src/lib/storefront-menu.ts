export interface MainMenuItem {
  label: string;
  href: string;
}

export const DEFAULT_MAIN_MENU: MainMenuItem[] = [
  { label: "Shop All Toys", href: "/shop" },
  { label: "Kids' Toys", href: "/shop?category=kids-toys" },
  { label: "New Arrivals", href: "/shop?sort=newest" },
  { label: "Return Gifts", href: "/return-gifts" },
  { label: "Our Story", href: "/#about" },
  { label: "Track Order", href: "/track-order" },
  { label: "Contact", href: "/contact" },
];

export function parseMainMenu(raw?: string | null): MainMenuItem[] {
  if (!raw) return DEFAULT_MAIN_MENU;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_MAIN_MENU;
    const valid = parsed.filter(
      (item): item is MainMenuItem =>
        Boolean(item) &&
        typeof item.label === "string" &&
        item.label.trim().length > 0 &&
        typeof item.href === "string" &&
        item.href.trim().length > 0
    );
    if (valid.length === 0) return DEFAULT_MAIN_MENU;

    const hasReturnGifts = valid.some(
      (item) => item.href === "/return-gifts" || item.href.startsWith("/return-gifts?")
    );
    if (!hasReturnGifts) {
      const insertAt = Math.min(3, valid.length);
      return [
        ...valid.slice(0, insertAt),
        { label: "Return Gifts", href: "/return-gifts" },
        ...valid.slice(insertAt),
      ];
    }

    return valid;
  } catch {
    return DEFAULT_MAIN_MENU;
  }
}
