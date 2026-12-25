import { EditorialBand, type BandProps } from "./EditorialBand";
import { HighlightsPanels, type HighlightsPanelsProps } from "./HighlightsPanels";

interface HighlightsBandProps extends Omit<BandProps, "index" | "children"> {
  /** One panel per business area. */
  panels: HighlightsPanelsProps["panels"];
}

export function HighlightsBand({ panels, ...band }: HighlightsBandProps) {
  return (
    <EditorialBand {...band} index={5}>
      <HighlightsPanels className="mt-10 md:mt-14" panels={panels} />
    </EditorialBand>
  );
}
