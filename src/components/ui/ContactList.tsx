import type { ReactNode } from "react";
import type { ContactDetails } from "@/lib/content";
import { cn } from "@/lib/utils/cn";

interface ContactListProps {
  contact: ContactDetails;
  labels: Record<"address" | "phone" | "email" | "hours" | "map", string>;
  className?: string;
}

const LINK =
  "inline-block py-0.5 underline decoration-line underline-offset-4 transition-colors duration-fast hover:text-accent hover:decoration-accent";

/** Contact details as a description list. Rows without a value are left out. */
export function ContactList({ contact, labels, className }: ContactListProps) {
  const all: [string, ReactNode][] = [
    [
      labels.phone,
      contact.phone && (
        <a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`} dir="ltr" className={LINK}>
          {contact.phone}
        </a>
      ),
    ],
    [
      labels.email,
      contact.email && (
        <a href={`mailto:${contact.email}`} dir="ltr" className={cn(LINK, "break-all")}>
          {contact.email}
        </a>
      ),
    ],
    [
      labels.address,
      contact.address && (
        <>
          <span className="whitespace-pre-line">{contact.address}</span>
          {contact.mapUrl && (
            <a
              href={contact.mapUrl}
              target="_blank"
              rel="noreferrer"
              className={cn(LINK, "mt-1 block w-fit")}
            >
              {labels.map}
            </a>
          )}
        </>
      ),
    ],
    [labels.hours, contact.hours],
  ];

  const rows = all.filter(([, value]) => value);
  if (rows.length === 0) return null;

  return (
    <dl className={className}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-label font-medium text-muted">{label}</dt>
          <dd className="mt-1">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
