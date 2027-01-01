import { pieceSize } from "@/lib/utils/shared-fabric";
import { nameList } from "@/lib/utils/shared-projects";
import {
  formatSize,
  stitchedSize,
  type DesignToSize,
  type Inches,
} from "@/lib/utils/stitched-size";

const PIXELS_PER_INCH = 9;

const toScale = ({ wide, high }: Inches) => ({
  width: wide * PIXELS_PER_INCH,
  height: high * PIXELS_PER_INCH,
});

/** A piece several projects are on, and each design's stitched size, drawn to one scale. */
export function SizesToScale({
  fabric,
  designs,
}: {
  fabric: { count: number; shortestEdgeInches: number; longestEdgeInches: number };
  designs: (DesignToSize & { id: string; name: string })[];
}) {
  const sized = designs.flatMap(({ id, name, ...design }) => {
    const size = stitchedSize(design, fabric.count);
    return size ? [{ id, name, size }] : [];
  });
  const unsized = designs.filter(({ id }) => !sized.some((design) => design.id === id));
  const widest = Math.max(...sized.map(({ size }) => size.wide));
  const measured = pieceSize(fabric);

  return (
    <div className="border-border mt-6 border-t pt-6">
      <h2 className="font-heading text-base font-semibold">Sizes</h2>
      <p className="text-muted-foreground mt-1 text-sm">
        Each design&apos;s stitched size on this piece, with no margin added. With more than one
        project on a piece, the app doesn&apos;t say whether they fit: that is yours to judge.
      </p>

      {(measured || sized.length > 0) && (
        // Safari gives a scrolling box no keyboard focus of its own
        <div
          role="group"
          aria-label="The piece and each design, drawn to one scale"
          tabIndex={0}
          className="focus-visible:ring-ring mt-4 flex items-start gap-7 overflow-x-auto rounded-md outline-none focus-visible:ring-2"
        >
          {measured && (
            <div
              data-testid="piece-to-scale"
              style={toScale({ wide: fabric.shortestEdgeInches, high: fabric.longestEdgeInches })}
              className="bg-muted border-border text-muted-foreground flex shrink-0 flex-col items-center justify-center rounded-sm border text-center text-xs"
            >
              <p>This piece</p>
              <p>{measured}</p>
            </div>
          )}
          {sized.length > 0 && (
            <ul className="shrink-0 space-y-3.5">
              {sized.map(({ id, name, size }) => (
                <li key={id} className="flex items-start gap-2.5">
                  <div style={{ width: widest * PIXELS_PER_INCH }} className="shrink-0">
                    <div
                      data-testid="design-to-scale"
                      style={toScale(size)}
                      className="bg-primary/15 border-primary rounded-xs border"
                    />
                  </div>
                  <div className="w-36 text-xs wrap-anywhere">
                    <p className="text-foreground font-semibold">{name}</p>
                    <p className="text-muted-foreground">{formatSize(size)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!measured && (
        <p className="text-muted-foreground mt-3 text-xs">
          This piece isn&apos;t measured yet, so it isn&apos;t drawn.
        </p>
      )}
      {unsized.length > 0 && (
        <p className="text-muted-foreground mt-3 text-xs wrap-anywhere">
          Not drawn, with no width and height recorded: {nameList(unsized.map(({ name }) => name))}.
        </p>
      )}
    </div>
  );
}
