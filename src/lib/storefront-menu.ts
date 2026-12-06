export interface MainMenuItem {
  label: string;
  href: string;
}

export const DEFAULT_MAIN_MENU: MainMenuItem[] = [
  { label: "Shop All Toys", href: "/shop" },
  { label: "Kids' Toys", href: "/shop?category=kids-toys" },
  { label: "New Arrivals", href: "/shop?sort=newest" },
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
    return valid.length > 0 ? valid : DEFAULT_MAIN_MENU;
  } catch {
    return DEFAULT_MAIN_MENU;
  }
}
