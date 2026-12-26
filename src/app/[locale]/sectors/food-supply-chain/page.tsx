import type { Metadata } from "next";

import { SectorPage } from "@/components/sectors/SectorPage";
import { createSectorMetadata } from "@/lib/seo/metadata";

// Shows published content, which is read on every visit, as on the homepage.
export const instant = false;

type Props = PageProps<"/[locale]/sectors/food-supply-chain">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return createSectorMetadata((await params).locale, "food-supply-chain");
}

export default async function Page({ params }: Props) {
  return <SectorPage sector="food-supply-chain" locale={(await params).locale} />;
}
