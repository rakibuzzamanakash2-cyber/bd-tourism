"use client";

import { Search } from "lucide-react";

/** A plain GET form, so search works before any JavaScript arrives. */
export function SearchField({
  defaultValue = "",
  autoFocus = false,
  compact = false,
}: {
  defaultValue?: string;
  autoFocus?: boolean;
  compact?: boolean;
}) {
  return (
    <form action="/search" role="search" className="relative">
      <label htmlFor={compact ? "q-compact" : "q"} className="sr-only">
        Search DeltaWay
      </label>
      <Search
        aria-hidden="true"
        className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute ${compact ? "size-4" : "size-5"}`}
      />
      <input
        id={compact ? "q-compact" : "q"}
        name="q"
        type="search"
        defaultValue={defaultValue}
        autoFocus={autoFocus}
        placeholder="Sylhet, tea, a haor…"
        className={`w-full rounded-full border border-forest-900/15 bg-paper pl-10 pr-4 text-ink placeholder:text-ink-mute focus:border-forest-900/40 focus:outline-none ${
          compact ? "py-1.5 text-sm" : "py-3"
        }`}
      />
    </form>
  );
}
