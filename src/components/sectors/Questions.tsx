import { Plus } from "lucide-react";

interface Question {
  question: string;
  answer: string;
}

/** Questions that open one at a time. The browser does it, so no JavaScript. */
export function Questions({ name, items }: { name: string; items: readonly Question[] }) {
  return (
    <div className="border-b border-line">
      {items.map(({ question, answer }) => (
        <details key={question} name={name} className="questions group border-t border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 [&::-webkit-details-marker]:hidden">
            <h3 className="font-display text-h3 text-balance">{question}</h3>
            <Plus
              aria-hidden="true"
              className="size-6 shrink-0 text-accent transition-[rotate] duration-base ease-out-expo group-open:rotate-45"
            />
          </summary>
          <p className="max-w-[38rem] pb-7 text-body text-pretty text-muted">{answer}</p>
        </details>
      ))}
    </div>
  );
}
