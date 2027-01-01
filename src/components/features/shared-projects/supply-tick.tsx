"use client";

import { CircleOff } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import { ColorSwatch } from "@/components/features/supplies/color-swatch";
import { SupplyTableSectionDivider } from "@/components/features/supply-table/supply-table-section-divider";
import { nameList } from "@/lib/utils/shared-projects";
import type { SharedSupplyRow } from "@/types/shared-projects";

/** Whether one project uses a supply on the shared list. */
export function SupplyTick({
  supply: { code, name },
  projectName,
  isUsed,
  onChange,
}: {
  supply: { code: string; name: string };
  projectName: string;
  isUsed: boolean;
  /** Told what the box now says, which a second tap before the first has saved turns back */
  onChange: (isUsed: boolean) => Promise<void>;
}) {
  const [, startTransition] = useTransition();
  const [isTicked, setIsTicked] = useOptimistic(isUsed);

  return (
    <label className="-my-[5px] flex h-11 w-6 shrink-0 cursor-pointer items-center md:h-9">
      <input
        type="checkbox"
        checked={isTicked}
        onChange={() =>
          startTransition(async () => {
            setIsTicked(!isTicked);
            await onChange(!isTicked);
          })
        }
        aria-label={`${code} ${name} is in ${projectName}`}
        className="border-border accent-primary block size-4 cursor-pointer rounded"
      />
    </label>
  );
}

/** Ticks or unticks every supply under a heading. */
export function TickAllButton({
  onClick,
  children,
}: {
  onClick: () => Promise<void>;
  children: React.ReactNode;
}) {
  const [isSaving, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isSaving}
      onClick={() => startTransition(onClick)}
      className="text-progress-foreground hover:text-selected-foreground focus-visible:ring-ring ml-auto inline-flex min-h-11 items-center rounded text-xs font-medium tracking-normal normal-case transition-colors outline-none focus-visible:ring-2 disabled:opacity-50 md:min-h-0"
    >
      {children}
    </button>
  );
}

/** The supplies on the shared list that a project does not use, at the foot of its own table. */
export function NotInUseRows({
  supplies,
  projectName,
  columns,
  onChoose,
}: {
  supplies: SharedSupplyRow[];
  projectName: string;
  columns: number;
  onChoose: (supplies: SharedSupplyRow[], isUsed: boolean) => Promise<void>;
}) {
  return (
    <>
      <SupplyTableSectionDivider
        icon={CircleOff}
        label={`Not in ${projectName}`}
        count={supplies.length}
        columns={columns}
        action={<TickAllButton onClick={() => onChoose(supplies, true)}>Select all</TickAllButton>}
      />
      {supplies.map((supply) => (
        <tr key={`${supply.kind}:${supply.supplyId}`}>
          <td colSpan={columns} className="border-muted border-b px-3 py-[5px]">
            <div className="flex items-center gap-2">
              <SupplyTick
                supply={supply}
                projectName={projectName}
                isUsed={false}
                onChange={(isUsed) => onChoose([supply], isUsed)}
              />
              <span className="flex min-w-0 items-center gap-2 opacity-60">
                <ColorSwatch hexColor={supply.hexColor} size="sm" />
                <span className="text-muted-foreground hidden text-xs whitespace-nowrap sm:inline">
                  {supply.brand}
                </span>
                <span className="font-mono text-xs font-semibold whitespace-nowrap">
                  {supply.code}
                </span>
                <span className="text-muted-foreground truncate text-xs">{supply.name}</span>
              </span>
              <span className="text-muted-foreground ml-auto pl-2 text-right text-xs">
                {supply.isUsed ? `Used by ${nameList(supply.removing.from)}` : "No project uses it"}
              </span>
            </div>
          </td>
        </tr>
      ))}
    </>
  );
}
