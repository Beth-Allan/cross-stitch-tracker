"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Link2, MoreHorizontal, Pencil, Plus, Unlink, X } from "lucide-react";
import { BackToGalleryLink } from "@/components/features/charts/back-to-gallery-link";
import { usePartWrite } from "@/components/features/charts/project-detail/use-part-write";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { renameSharedProjects } from "@/lib/actions/shared-project-actions";
import { projectCount as countOfProjects } from "@/lib/utils/shared-projects";
import { MAX_SHARED_NAME_LENGTH } from "@/lib/validations/shared-projects";
import { ShareSuppliesDialog } from "./share-supplies-dialog";
import { StopSharingDialog } from "./stop-sharing-dialog";

const ICON_BUTTON =
  "text-muted-foreground hover:bg-accent focus-visible:ring-ring flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg transition-colors outline-none focus-visible:ring-2 disabled:opacity-50";

export function SharedProjectsHeader({
  id,
  name,
  projectCount,
}: {
  id: string;
  name: string;
  projectCount: number;
}) {
  const router = useRouter();
  const [isAdding, setIsAdding] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  // The name box goes when it closes, so the pencil that takes its place takes the keyboard too
  const [hasRenamed, setHasRenamed] = useState(false);
  const nameBoxRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <BackToGalleryLink />
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAdding(true)}
            className="min-h-11 md:min-h-0"
          >
            <Plus className="size-4" data-icon="inline-start" />
            Add project
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger aria-label="Shared projects actions" className={ICON_BUTTON}>
              <MoreHorizontal className="size-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={8}
              className="w-48"
              // Left alone, the closing menu takes the keyboard back from the name box it opened
              finalFocus={() => nameBoxRef.current ?? true}
            >
              <DropdownMenuItem onClick={() => setIsRenaming(true)}>
                <Pencil className="size-4" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => setIsStopping(true)}>
                <Unlink className="size-4" />
                Stop sharing…
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div>
        <p className="text-muted-foreground inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase">
          <Link2 aria-hidden="true" className="size-3.5" />
          Shared projects
        </p>
        {isRenaming ? (
          <RenameForm
            id={id}
            name={name}
            inputRef={nameBoxRef}
            onClose={() => {
              setIsRenaming(false);
              setHasRenamed(true);
            }}
          />
        ) : (
          <div className="flex items-center gap-1">
            <h1 className="font-heading text-foreground min-w-0 text-2xl font-semibold wrap-anywhere lg:text-3xl">
              {name}
            </h1>
            <button
              type="button"
              aria-label="Edit name"
              autoFocus={hasRenamed}
              onClick={() => setIsRenaming(true)}
              className={ICON_BUTTON}
            >
              <Pencil className="size-4" />
            </button>
          </div>
        )}
        <p className="text-muted-foreground text-base">
          {countOfProjects(projectCount)} · one supply list
        </p>
      </div>

      <ShareSuppliesDialog open={isAdding} onOpenChange={setIsAdding} target={{ addTo: id }} />
      <StopSharingDialog
        open={isStopping}
        onOpenChange={setIsStopping}
        sharedProjects={{ id, name }}
        onDone={() => router.push("/charts")}
      />
    </div>
  );
}

function RenameForm({
  id,
  name,
  inputRef,
  onClose,
}: {
  id: string;
  name: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState(name);
  const { error, isPending, run } = usePartWrite();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    run(() => renameSharedProjects(id, { name: typed }), onClose);
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-center gap-1">
        <Input
          ref={inputRef}
          autoFocus
          onFocus={(e) => e.target.select()}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && !isPending && onClose()}
          maxLength={MAX_SHARED_NAME_LENGTH}
          readOnly={isPending}
          aria-label="Name"
          className="font-heading h-11 max-w-md text-xl font-semibold md:text-2xl"
        />
        <button type="submit" aria-label="Save name" disabled={isPending} className={ICON_BUTTON}>
          <Check className="text-primary size-5" />
        </button>
        <button
          type="button"
          aria-label="Cancel editing"
          onClick={onClose}
          disabled={isPending}
          className={ICON_BUTTON}
        >
          <X className="size-5" />
        </button>
      </div>
      {error && (
        <p role="alert" className="text-destructive mt-1 text-sm">
          {error}
        </p>
      )}
    </form>
  );
}
