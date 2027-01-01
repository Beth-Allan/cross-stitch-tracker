import type { ComponentType, ReactNode } from "react";

interface SupplyTableSectionDividerProps {
  icon: ComponentType<{ className?: string }>;
  label: string;
  count: number;
  /** How many columns its table has */
  columns?: number;
  /** Set to show the heading over an empty section, which is left out otherwise */
  showsNone?: boolean;
  /** At the heading's end: what can be done to all that is under it */
  action?: ReactNode;
}

export function SupplyTableSectionDivider({
  icon: Icon,
  label,
  count,
  columns = 7,
  showsNone = false,
  action,
}: SupplyTableSectionDividerProps) {
  if (count === 0 && !showsNone) return null;

  return (
    <tr>
      <td colSpan={columns} className="border-border bg-background border-b-2 px-3 pt-3 pb-2">
        <div className="text-muted-foreground flex items-center gap-2 text-[11px] font-semibold tracking-[0.05em] uppercase">
          <Icon className="h-3.5 w-3.5" />
          <span>{label}</span>
          <span className="bg-muted text-muted-foreground rounded-full px-[7px] py-[1px] text-[10px] font-semibold">
            {count}
          </span>
          {action}
        </div>
      </td>
    </tr>
  );
}
