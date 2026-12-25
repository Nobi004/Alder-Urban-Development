import { EditorialBand, type BandItem, type BandProps } from "./EditorialBand";
import { NewsList } from "./NewsList";

interface NewsBandProps extends Omit<BandProps, "index" | "children"> {
  /** Published articles, newest first. */
  items: readonly BandItem[];
}

export function NewsBand({ items, body, ...band }: NewsBandProps) {
  return (
    // The body says that nothing is published yet, so it goes once there is news.
    <EditorialBand {...band} body={items.length > 0 ? undefined : body} index={6}>
      <NewsList className="mt-10 md:mt-14" items={items} />
    </EditorialBand>
  );
}
