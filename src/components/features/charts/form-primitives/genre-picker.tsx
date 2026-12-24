"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface Genre {
  id: string;
  name: string;
}

interface GenrePickerProps {
  genres: Genre[];
  selectedIds: string[];
  onToggle: (genreId: string) => void;
  onAddGenre: (name: string) => Promise<void>;
}

export function GenrePicker({ genres, selectedIds, onToggle, onAddGenre }: GenrePickerProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const close = () => {
    setIsAdding(false);
    setNewName("");
    setError(null);
  };

  const handleSubmit = async () => {
    const trimmed = newName.trim();
    if (!trimmed || isSubmitting) return;

    // Asked here because the server counts capitals: it would add "animal" beside "Animal".
    const listed = genres.find((genre) => genre.name.toLowerCase() === trimmed.toLowerCase());
    if (listed) {
      setError(`'${listed.name}' is already on the list.`);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await onAddGenre(trimmed);
      close();
    } catch (error) {
      console.error("Add genre failed:", error);
      setError(error instanceof Error ? error.message : "Failed to create genre");
      // Keep input open on error so user can retry
      inputRef.current?.focus();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBlur = (e: React.FocusEvent) => {
    // Only cancel if focus moves outside the GenrePicker container
    if (containerRef.current && !containerRef.current.contains(e.relatedTarget as Node)) {
      close();
    }
  };

  return (
    <div ref={containerRef} className="flex flex-wrap gap-2">
      {genres.map((genre) => {
        const selected = selectedIds.includes(genre.id);
        return (
          <button
            key={genre.id}
            type="button"
            onClick={() => onToggle(genre.id)}
            aria-pressed={selected}
            className={cn(
              "focus-visible:ring-ring rounded-full border px-3 py-1.5 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
              selected
                ? "border-primary/30 bg-primary/10 text-primary font-medium"
                : "border-border bg-muted text-muted-foreground hover:border-border/80",
            )}
          >
            {genre.name}
          </button>
        );
      })}
      {isAdding ? (
        <div className="relative flex items-center gap-1.5" onBlur={handleBlur}>
          <label htmlFor="new-genre" className="sr-only">
            New genre name
          </label>
          <input
            id="new-genre"
            ref={inputRef}
            type="text"
            value={newName}
            onChange={(e) => {
              setNewName(e.target.value);
              setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void handleSubmit();
              }
              if (e.key === "Escape") {
                close();
              }
            }}
            autoFocus
            placeholder="Genre name"
            disabled={isSubmitting}
            aria-invalid={error !== null}
            aria-describedby={error ? "new-genre-error" : undefined}
            className="border-primary/30 bg-background focus:ring-ring w-40 rounded-full border px-3 py-1.5 text-xs focus:ring-2 focus:outline-none"
          />
          <button
            type="button"
            // Safari never focuses a clicked button, so the input's blur would see no
            // relatedTarget and close the picker before this click lands.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => void handleSubmit()}
            disabled={isSubmitting || !newName.trim()}
            className="border-primary/30 text-primary hover:bg-primary/10 disabled:text-muted-foreground rounded-full border px-2.5 py-1.5 text-xs transition-colors disabled:opacity-50"
          >
            Add
          </button>
          {error && (
            // Out of the flow: leaving the box removes the message on mouse down, and a form that
            // moved up then would slide the thing being clicked out from under the pointer.
            <p
              id="new-genre-error"
              role="alert"
              className="text-destructive absolute inset-x-0 top-full mt-1 text-xs"
            >
              {error}
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            // A refusal that arrived after the box was closed is not about the next name.
            setError(null);
            setIsAdding(true);
          }}
          disabled={isSubmitting}
          className="border-border text-muted-foreground hover:border-primary/30 hover:text-primary rounded-full border border-dashed px-3 py-1.5 text-xs transition-colors"
        >
          + Add
        </button>
      )}
    </div>
  );
}
