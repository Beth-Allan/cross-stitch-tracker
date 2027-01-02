"use client";

import { useId, useState } from "react";
import { ChevronDown, Plus, X, type LucideIcon } from "lucide-react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface SelectOption {
  value: string;
  label: string;
  /** A second line under the label, which a search matches too */
  note?: { icon: LucideIcon; text: string };
}

interface SearchableSelectProps {
  options: SelectOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  onAddNew?: (searchTerm: string) => void;
  placeholder?: string;
  /** Shown when nothing matches -- a caller whose list failed to load says so here */
  emptyMessage?: string;
  disabled?: boolean;
}

export function SearchableSelect({
  options,
  value,
  onChange,
  onAddNew,
  placeholder = "Select...",
  emptyMessage = "No results found.",
  disabled,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const instanceId = useId();
  const listboxId = `searchable-select-listbox-${instanceId}`;

  const selectedLabel = options.find((o) => o.value === value)?.label;

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    // Forward printable characters to the search input by opening the popover
    if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      setOpen(true);
      setSearch(e.key);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          role="combobox"
          onKeyDown={handleTriggerKeyDown}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? listboxId : undefined}
          disabled={disabled}
          className={cn(
            "border-border bg-background flex h-9 w-full items-center justify-between rounded-lg border px-3 text-sm transition-colors",
            "focus:border-primary focus:ring-ring focus:ring-2 focus:outline-none",
            "disabled:cursor-not-allowed disabled:opacity-50",
            !selectedLabel && "text-muted-foreground",
          )}
        >
          <span className="truncate">{selectedLabel ?? placeholder}</span>
          <ChevronDown className="text-muted-foreground ml-2 size-4 shrink-0" />
        </PopoverTrigger>
        <PopoverContent className="w-(--anchor-width) p-0" align="start" sideOffset={4}>
          <Command>
            <CommandInput placeholder="Search..." value={search} onValueChange={setSearch} />
            <CommandList id={listboxId} role="listbox">
              <CommandEmpty>{emptyMessage}</CommandEmpty>
              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={option.note ? `${option.label} ${option.note.text}` : option.label}
                    data-checked={value === option.value ? "true" : undefined}
                    onSelect={() => {
                      onChange(option.value);
                      setOpen(false);
                      setSearch("");
                    }}
                    className={cn(value === option.value && "bg-primary/10 text-primary")}
                  >
                    {option.note ? (
                      <span className="min-w-0 wrap-anywhere">
                        {option.label}
                        <span className="text-muted-foreground flex gap-1.5 text-xs">
                          <option.note.icon aria-hidden="true" className="mt-0.5 size-3" />
                          <span>{option.note.text}</span>
                        </span>
                      </span>
                    ) : (
                      option.label
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
              {onAddNew && (
                <>
                  <CommandSeparator />
                  <CommandGroup forceMount>
                    <CommandItem
                      forceMount
                      onSelect={() => {
                        onAddNew(search.trim());
                        setOpen(false);
                        setSearch("");
                      }}
                      className="text-primary"
                    >
                      <Plus className="mr-2 size-4" />
                      {search.trim() ? `Add "${search.trim()}"` : "Add New"}
                    </CommandItem>
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value && !disabled && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="text-muted-foreground hover:text-foreground rounded p-1 transition-colors"
          aria-label="Clear selection"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
