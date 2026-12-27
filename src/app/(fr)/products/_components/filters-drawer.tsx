"use client";

import { IconClose, IconFilter } from "@/components/icons";
import { useState } from "react";
import { useT } from "@/components/locale-provider";

/** Mobile filters drawer (slide-in panel + overlay). Desktop uses the sidebar. */
export function FiltersDrawer({
  const t = useT();
  children,
  activeCount,
}: {
  children: React.ReactNode;
  activeCount: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center gap-2 rounded-sm border border-sand-300 bg-surface px-3 text-body font-medium text-ink transition-colors duration-150 hover:bg-sand-100"
      >
        <IconFilter className="h-4 w-4" />
        {t.listing.filters}
        {activeCount > 0 ? (
          <span className="rounded-full bg-clay-600 px-1.5 py-0.5 text-meta font-semibold tabular-nums text-white">
            {activeCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="absolute inset-y-0 left-0 w-80 max-w-[85vw] overflow-y-auto bg-surface p-4 shadow-pop">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-body font-semibold text-ink">{t.listing.filters}</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer les filtres"
                className="rounded-sm p-2.5 text-ink transition-colors duration-150 hover:bg-sand-100"
              >
                <IconClose className="h-5 w-5" />
              </button>
            </div>
            {children}
          </div>
        </div>
      ) : null}
    </>
  );
}
