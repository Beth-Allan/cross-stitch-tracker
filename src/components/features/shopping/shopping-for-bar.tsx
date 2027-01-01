"use client";

import { Link2, ShoppingBag, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ShoppingEntry } from "@/types/shopping";

interface ShoppingForBarProps {
  selected: ShoppingEntry[];
  onRemove: (entryId: string) => void;
  onClearAll: () => void;
}

export function ShoppingForBar({ selected, onRemove, onClearAll }: ShoppingForBarProps) {
  return (
    <div
      className={cn(
        "bg-background/80 sticky top-0 z-20 backdrop-blur-sm",
        "border-border border-b px-4 py-2",
      )}
    >
      {selected.length === 0 ? (
        <div className="flex items-center gap-2">
          <ShoppingBag className="text-muted-foreground h-4 w-4" />
          <span className="text-muted-foreground text-sm">
            No projects selected. Choose projects below to start your shopping trip
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-muted-foreground mr-0.5 text-xs font-medium tracking-wider uppercase">
            Shopping for:
          </span>
          {selected.map((entry) => (
            // Intentionally deviates from DesignOS rounded-full pills -- squared chips better fit shopping cart UI convention.
            <span
              key={entry.id}
              className="bg-selected text-selected-foreground border-selected-border flex items-center gap-1 rounded-lg border px-3 py-1 text-sm"
            >
              {entry.isShared && <Link2 aria-hidden="true" className="size-3.5 shrink-0" />}
              {entry.name}
              <button
                type="button"
                onClick={() => onRemove(entry.id)}
                className="text-selected-foreground hover:text-foreground focus-visible:ring-ring rounded-sm transition-colors outline-none focus-visible:ring-2"
                aria-label={`Remove ${entry.name}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={onClearAll}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring ml-1 rounded-sm text-sm underline transition-colors outline-none focus-visible:ring-2"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
