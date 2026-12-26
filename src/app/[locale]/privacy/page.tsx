import type { Metadata } from "next";

import { LegalPage } from "@/components/pages/LegalPage";
import { createLegalMetadata } from "@/lib/seo/metadata";

export const instant = false;

type Props = PageProps<"/[locale]/privacy">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return createLegalMetadata((await params).locale, "privacy");
}

export default async function Page({ params }: Props) {
  return <LegalPage page="privacy" locale={(await params).locale} />;
}
