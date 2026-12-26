import type { Metadata } from "next";

import { LegalPage } from "@/components/pages/LegalPage";
import { createLegalMetadata } from "@/lib/seo/metadata";

export const instant = false;

type Props = PageProps<"/[locale]/terms">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return createLegalMetadata((await params).locale, "terms");
}

export default async function Page({ params }: Props) {
  return <LegalPage page="terms" locale={(await params).locale} />;
}
