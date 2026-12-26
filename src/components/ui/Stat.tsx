interface StatProps {
  value: string;
  label: string;
}

/** One figure. Use inside a `<dl>`. */
export function Stat({ value, label }: StatProps) {
  return (
    <div className="flex flex-col-reverse justify-end gap-3 border-t border-line pt-6">
      <dt className="max-w-[16rem] text-body text-muted">{label}</dt>
      <dd className="font-display text-h2 font-normal tracking-display lining-nums">{value}</dd>
    </div>
  );
}
