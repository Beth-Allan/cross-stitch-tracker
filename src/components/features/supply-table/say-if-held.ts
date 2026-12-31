import { toast } from "sonner";

/**
 * Says so when a have was saved as less than she entered, and answers whether it was. One message
 * however many saves it took, since a have typed for several projects is saved line by line.
 */
export function sayIfHeld(entered: number, saved: number | undefined): boolean {
  if (saved === undefined || saved >= entered) return false;
  toast.info(
    "That is more than your shared projects need between them, so the extra wasn't saved.",
    { id: "have-held" },
  );
  return true;
}
