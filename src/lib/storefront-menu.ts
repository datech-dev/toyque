export interface MainMenuItem {
  label: string;
  href: string;
}

export const DEFAULT_MAIN_MENU: MainMenuItem[] = [
  { label: "Shop all", href: "/shop" },
  { label: "Hair accessories", href: "/shop?category=hair-accessories" },
  { label: "Jewellery", href: "/shop?category=jewellery" },
  { label: "Kids' toys", href: "/shop?category=kids-toys" },
  { label: "Earring sets", href: "/shop?category=earrings" },
  { label: "Scrunchies", href: "/shop?category=scrunchies" },
  { label: "New arrivals", href: "/shop?sort=newest" },
  { label: "Our Story", href: "/#about" },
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
