"use client";

import { ErrorContent } from "@/components/layout/error-content";

/**
 * Shown when a page in this section throws — a district query that fails, a
 * tour page that cannot reach the database.
 *
 * Without this file, Next reaches past this section's layout for the root
 * app/error.tsx, and the visitor loses the header and footer at exactly the
 * moment they need a way out of the page.
 */
export default function MarketingError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorContent {...props} />;
}
