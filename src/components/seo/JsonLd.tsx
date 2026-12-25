import { safeJsonLdString } from "@/lib/seo";

interface JsonLdProps {
  data: Record<string, unknown>;
}

/**
 * Safe server-component wrapper for JSON-LD structured data.
 * Escapes `<` characters to prevent script injection.
 */
export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLdString(data) }}
    />
  );
}
