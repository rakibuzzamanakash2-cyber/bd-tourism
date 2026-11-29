"use client";

import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ErrorContent } from "@/components/layout/error-content";

/** For a failure above every section layout, so there is no chrome to sit inside. */
export default function Error(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <SiteHeader />
      <main>
        <ErrorContent {...props} />
      </main>
      <SiteFooter />
    </>
  );
}
