import type { Metadata } from "next";

export const SITE_CONFIG = {
  name: "Toyque",
  legalName: "Toyque Retail",
  url: (process.env.NEXT_PUBLIC_APP_URL || "https://toyque.com").replace(/\/$/, ""),
  locale: "en_IN",
  country: "IN",
  currency: "INR",
  defaultTitle: "Toyque | Buy Kids' Wooden Toys, Sensory Puzzles & Gifts Online India",
  titleTemplate: "%s | Toyque",
  defaultDescription:
    "Shop safe, non-toxic wooden toys, STEM & sensory puzzles, kids' hair accessories, jewellery, and birthday return gifts online in India. BIS-aligned child-safe finishes, curated by age group, with pan-India delivery.",
  defaultOgImage: "/products/catalog/brand_story.webp",
  twitterHandle: "@toyqueindia",
  contactPhone: "+91-7338877619",
  keywords: [
    // Brand
    "Toyque",
    "Toyque India",
    // Age & developmental (Indian parent high-intent)
    "toys for 1 year old online India",
    "toys for 2 year old",
    "learning toys for 3 year old",
    "educational toys for toddlers",
    "toys for 5 year old boy girl",
    "baby sensory toys India",
    // Core toy categories
    "wooden toys online India",
    "Montessori toys India",
    "STEM toys for kids India",
    "sensory puzzles for kids",
    "non-toxic kids toys",
    "child-safe wooden toys",
    "BIS certified kids toys",
    // Accessories & jewellery
    "kids hair accessories India",
    "hair clips for girls",
    "kids scrunchies online",
    "children jewellery gift sets",
    // Gifting & return gifts
    "birthday return gifts for kids India",
    "bulk return gifts MOQ 25",
    "gifts under 999 for kids",
    "kids birthday gift hampers India",
    "Diwali gifts for kids",
  ],
} as const;

export function getAbsoluteUrl(path: string = "/"): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_CONFIG.url}${normalized}`;
}

export function safeJsonLdString(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    logo: getAbsoluteUrl("/images/toyque-logo.png"),
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: SITE_CONFIG.contactPhone,
        contactType: "customer service",
        areaServed: "IN",
        availableLanguage: ["English", "Hindi", "Tamil"],
      },
    ],
  };
}

export function buildWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_CONFIG.url}/shop?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : getAbsoluteUrl(item.url),
    })),
  };
}

export interface FaqItem {
  question: string;
  answer: string;
}

export function buildFaqSchema(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords,
  image,
  noIndex = false,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const canonicalUrl = getAbsoluteUrl(path);
  const ogImage = image
    ? image.startsWith("http")
      ? image
      : getAbsoluteUrl(image)
    : getAbsoluteUrl(SITE_CONFIG.defaultOgImage);

  return {
    title,
    description,
    keywords: keywords ?? [...SITE_CONFIG.keywords],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? { index: false, follow: true }
      : { index: true, follow: true, googleBot: { index: true, follow: true } },
    openGraph: {
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      locale: SITE_CONFIG.locale,
      type: "website",
      images: [{ url: ogImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      images: [ogImage],
    },
  };
}

export const STOREFRONT_HOME_FAQS: FaqItem[] = [
  {
    question: "Are Toyque wooden toys and sensory puzzles safe for toddlers in India?",
    answer:
      "Yes. Toyque curates child-safe, non-toxic wooden toys, sensory puzzles, and accessories with smooth rounded edges and BPA-free finishes suitable for babies, toddlers, and growing kids.",
  },
  {
    question: "Do you offer pan-India shipping and free delivery?",
    answer:
      "Yes, Toyque ships across India. Free shipping is available on orders above ₹999, with a flat ₹70 shipping charge on smaller orders.",
  },
  {
    question: "Can I order birthday return gifts in bulk from Toyque?",
    answer:
      "Yes! Our Return Gifts section offers curated party return gifts at wholesale pricing with a minimum order quantity (MOQ) of 25 pieces and quick WhatsApp quotes.",
  },
  {
    question: "How do I choose the right toy by age group?",
    answer:
      "Use our age carousels on the homepage or the interactive Gift Finder to filter safe, developmental toys for 0-2 years, 3-5 years, 6-8 years, and 9+ years by budget and STEM focus.",
  },
];
