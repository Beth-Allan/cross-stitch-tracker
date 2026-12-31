import { useRef } from "react";
import {
  usePartWrite,
  type WriteResult,
} from "@/components/features/charts/project-detail/use-part-write";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBoxRead } from "./use-box-read";

const FIGURES_FAILED = "Couldn't work out what changes. Please try again.";

/** The names as the drawings join them: "Sugar Skull, Marigolds and Guitar". */
export const nameList = (names: string[]) => new Intl.ListFormat("en-GB").format(names);

interface StoppingDialogProps<Figures> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** What changes, read as the box opens: it cannot be confirmed before she has seen it */
  read: () => Promise<({ success: true } & Figures) | { success: false; error: string }>;
  children: (figures: Figures) => React.ReactNode;
  confirm: string;
  confirming: string;
  write: () => Promise<WriteResult>;
  onDone?: () => void;
}

/** The box both ways out of sharing ask in: what changes, then Cancel or the act itself. */
export function StoppingDialog<Figures>({
  open,
  onOpenChange,
  title,
  ...contents
}: StoppingDialogProps<Figures>) {
  const { error, isPending, run, guardClose } = usePartWrite();
  const handleOpenChange = guardClose(onOpenChange);
  const boxRef = useRef<HTMLDivElement>(null);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        ref={boxRef}
        // Cancel would take the keyboard, and scroll a long box past what it says
        initialFocus={boxRef}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <Contents
          {...contents}
          error={error}
          isPending={isPending}
          onCancel={() => handleOpenChange(false)}
          onConfirm={() =>
            run(contents.write, () => {
              onOpenChange(false);
              contents.onDone?.();
            })
          }
        />
      </DialogContent>
    </Dialog>
  );
}

/** Its own component so that closing the box, which unmounts it, reads afresh the next time. */
function Contents<Figures>({
  read,
  children,
  confirm,
  confirming,
  error,
  isPending,
  onCancel,
  onConfirm,
}: Pick<StoppingDialogProps<Figures>, "read" | "children" | "confirm" | "confirming"> & {
  error: string | null;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { data, error: readError } = useBoxRead(read, FIGURES_FAILED);
  const shownError = error ?? readError;

  return (
    <>
      {data ? (
        <DialogDescription
          render={<div />}
          className="text-foreground min-w-0 space-y-2 wrap-anywhere"
        >
          {children(data)}
        </DialogDescription>
      ) : (
        !readError && (
          <p role="status" className="text-muted-foreground py-4 text-center">
            Working out what changes…
          </p>
        )
      )}
      {shownError && (
        <p role="alert" className="text-destructive text-sm">
          {shownError}
        </p>
      )}
      <DialogFooter>
        <Button
          variant="outline"
          onClick={onCancel}
          disabled={isPending}
          className="min-h-11 md:min-h-0"
        >
          Cancel
        </Button>
        <Button
          variant="destructive"
          onClick={onConfirm}
          disabled={isPending || !data}
          className="min-h-11 md:min-h-0"
        >
          {isPending ? confirming : confirm}
        </Button>
      </DialogFooter>
    </>
  );
}
