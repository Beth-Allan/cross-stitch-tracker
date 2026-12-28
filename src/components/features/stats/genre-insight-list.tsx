import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import type { GenreInsight } from "@/types/stats";

interface GenreInsightListProps {
  items: GenreInsight[];
}

export function GenreInsightList({ items }: GenreInsightListProps) {
  return (
    <Card>
      <CardHeader>
        <h3 className="font-heading flex items-center gap-2 text-sm font-semibold">
          <BarChart3 className="text-primary h-4 w-4" />
          Most Stitched Genres
        </h3>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-muted-foreground py-4 text-sm">No stitched genres to show</p>
        ) : (
          <div className="space-y-1">
            {items.map((item, index) => (
              <div key={item.genreId} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground w-5 font-mono text-xs tabular-nums">
                    {index + 1}.
                  </span>
                  <Link
                    href={`/genres/${item.genreId}`}
                    className="text-foreground hover:text-primary decoration-border hover:decoration-primary text-sm underline underline-offset-2 transition-colors"
                  >
                    {item.name}
                  </Link>
                </div>
                <div className="text-muted-foreground flex shrink-0 flex-col items-end font-mono text-xs tabular-nums">
                  <span>{item.totalStitches.toLocaleString()} stitches</span>
                  <span className="text-muted-foreground/70 text-[10px]">
                    {item.projectCount} {item.projectCount === 1 ? "project" : "projects"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
