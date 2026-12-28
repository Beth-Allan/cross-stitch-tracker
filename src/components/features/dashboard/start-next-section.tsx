import { GalleryCard } from "@/components/features/gallery/gallery-card";
import type { GalleryCardData } from "@/components/features/gallery/gallery-types";
import { LinkButton } from "@/components/ui/link-button";
import { SectionHeading } from "./section-heading";

/** Beth's number: the rest are a link away, so the dashboard stays short however many are starred. */
const SHOWN = 6;

/** The dashboard's Start Next: the first starred charts, and a link to all of them when there are more. */
export function StartNextSection({ cards }: { cards: GalleryCardData[] }) {
  return (
    <section>
      <SectionHeading
        title="Start Next"
        action={
          cards.length > SHOWN && (
            <LinkButton href="/charts?tab=whats-next" variant="ghost" size="sm">
              See all {cards.length} starred
            </LinkButton>
          )
        }
      />
      <div className="mt-4">
        {cards.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
            {cards.slice(0, SHOWN).map((card) => (
              <GalleryCard key={card.chartId} card={card} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground py-8 text-center text-sm">
            Star a chart you want to start next to see it here.
          </p>
        )}
      </div>
    </section>
  );
}
