import type { TextBlock } from "@/lib/content/text";
import { cn } from "@/lib/utils/cn";

/** A long text in one readable column. */
export function Prose({ blocks, className }: { blocks: readonly TextBlock[]; className?: string }) {
  return (
    <div className={cn("max-w-[42rem] text-body [&>*+*]:mt-6", className)}>
      {blocks.map((block, index) => {
        if (block.kind === "heading") {
          return (
            <h2 key={index} className="pt-6 font-display text-h3 text-balance">
              {block.text}
            </h2>
          );
        }
        if (block.kind === "list") {
          return (
            <ul key={index} className="list-disc space-y-2 ps-5 marker:text-accent">
              {block.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className="text-pretty wrap-break-word whitespace-pre-line">
            {block.text}
          </p>
        );
      })}
    </div>
  );
}
