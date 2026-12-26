import { getTranslations } from "next-intl/server";

import { Container } from "@/components/layout/Container";
import { Section } from "@/components/layout/Section";
import { ReadingLight } from "@/components/motion/ReadingLight";
import { LineReveal } from "@/components/motion/LineReveal";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/Button";
import { Gallery } from "@/components/ui/Gallery";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Link } from "@/i18n/navigation";
import type { SectorSceneContent } from "@/lib/api/content";
import { sectorNav, sectorOpenings, sectorPath, type SectorId } from "@/lib/config/site";
import { DEMO_CONTENT } from "@/lib/content";
import { pick } from "@/lib/content/pick";
import { getSectorScene, sectorKeys, type SectorKey } from "@/lib/content/sector";
import { pageGallery, servicePictures } from "@/lib/demo/sector-pages";
import { NextSector } from "./NextSector";
import { Questions } from "./Questions";
import { SectorHero } from "./SectorHero";
import { SectorProcess } from "./SectorProcess";
import { SectorServices, type SectorService } from "./SectorServices";

interface Point {
  title: string;
  text: string;
}

/** The texts of one sector in the `SectorPages` messages. */
interface PageCopy {
  statement: string;
  promises: Point[];
  servicesLine1: string;
  servicesLine2: string;
  details: Record<string, string[]>;
  processLine1: string;
  processLine2: string;
  process: Point[];
  galleryTitle?: string;
  gallery?: { title: string; alt: string }[];
  questions: { question: string; answer: string }[];
}

/** The categories, rooms or services of a sector, with their pictures. */
function listServices(
  key: SectorKey,
  scene: SectorSceneContent,
  copy: Record<string, unknown>,
  page: PageCopy,
): SectorService[] {
  const shot = (index: number) => {
    const shots = servicePictures[key];
    return shots.length > 0 ? shots[index % shots.length] : undefined;
  };
  if (key === "hospitality") {
    return (scene.rooms ?? []).map((room) => ({
      id: room.id,
      title: pick(copy, `rooms.${room.nameKey}`),
      text: pick(copy, `rooms.${room.descKey}`),
      details: page.details[room.nameKey] ?? [],
      picture: room.image,
      pictureAlt: pick(copy, room.imageAltKey ?? ""),
    }));
  }
  const [group, entries] =
    key === "food" ? ["categories", scene.categories] : ["services", scene.services];
  return (entries ?? []).map((entry, index) => ({
    id: entry.id,
    title: pick(copy, `${group}.${entry.labelKey}`),
    text: pick(copy, `${group}.${entry.blurbKey}`),
    details: page.details[entry.labelKey] ?? [],
    pictureAlt: "",
    ...shot(index),
  }));
}

/**
 * The page of one sector. All three share this order: opening, overview,
 * services, how it works, pictures, questions, next sector. The promises,
 * details, steps and questions are sample texts, so they show only while demo
 * content is on; blocks without content close up.
 */
export async function SectorPage({ sector, locale }: { sector: SectorId; locale: string }) {
  const key = sectorKeys[sector];
  const [pages, home, nav, controls] = await Promise.all([
    getTranslations({ locale, namespace: "SectorPages" }),
    getTranslations({ locale, namespace: "Home" }),
    getTranslations({ locale, namespace: "Nav" }),
    getTranslations({ locale, namespace: "Gallery" }),
  ]);
  const page = pages.raw(key) as PageCopy;
  const copy = home.raw(`sectors.${key}`) as Record<string, unknown>;
  const scene = await getSectorScene(key, copy, locale);

  const services = listServices(key, scene, copy, DEMO_CONTENT ? page : { ...page, details: {} }).filter(
    ({ title }) => title,
  );
  const amenities = key === "hospitality" ? (scene.amenities ?? []) : [];
  const pictures = pageGallery[key] ?? [];
  const position = sectorNav.findIndex(({ section }) => section === sector);
  const next = sectorNav[(position + 1) % sectorNav.length];
  const name = nav(sectorNav[position].labelKey);
  const contact = { pathname: "/", hash: "contact" };
  /** Unique across pages: Next.js keeps a page it has left in the document. */
  const id = (part: string) => `${key}-${part}`;

  return (
    <>
      <SectorHero
        id={id("title")}
        title={name}
        statement={page.statement}
        opening={sectorOpenings[sector]}
        breadcrumb={
          <nav aria-label={pages("common.breadcrumb")}>
            <ol className="flex flex-wrap items-center gap-x-2.5 text-small text-paper/80 [&>li+li]:before:me-2.5 [&>li+li]:before:text-gold-400 [&>li+li]:before:content-['/']">
              <li>
                <Link href="/" className="inline-block py-1 hover:text-gold-400">
                  {nav("home")}
                </Link>
              </li>
              <li>
                <Link
                  href={{ pathname: "/", hash: "sectors" }}
                  className="inline-block py-1 hover:text-gold-400"
                >
                  {nav("sectors")}
                </Link>
              </li>
              <li aria-current="page">{name}</li>
            </ol>
          </nav>
        }
        actions={
          <>
            <Button href={contact} variant="solid">
              {pages("common.contact")}
            </Button>
            {services.length > 0 && (
              <Button href={{ pathname: sectorPath(sector), hash: id("services") }}>
                {pages("common.explore")}
              </Button>
            )}
          </>
        }
      />

      <Reveal>
        <Section id={id("overview")} labelledBy={id("overview-title")} tone="light">
          <Container>
            <div className="grid gap-10 md:grid-cols-12 md:gap-8 lg:gap-12">
              <LineReveal
                as="h2"
                id={id("overview-title")}
                lines={scene.headlineLines.filter(Boolean)}
                className="font-display text-h1 font-normal tracking-display md:col-span-7"
              />
              <div className="max-w-[34rem] self-end md:col-span-5">
                <ReadingLight text={scene.lead} className="text-lead" />
                <ReadingLight text={scene.body} className="mt-5 text-body text-muted" />
              </div>
            </div>
            {DEMO_CONTENT && (
              <>
                <h3 className="mt-16 text-small font-semibold text-accent md:mt-28">
                  {pages("common.promises")}
                </h3>
                <ul className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-3">
                  {page.promises.map(({ title, text }) => (
                    <li key={title} className="border-t border-line pt-6">
                      <h4 className="font-display text-h3">{title}</h4>
                      <p className="mt-3 text-body text-pretty text-muted">{text}</p>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Container>
        </Section>

        {services.length > 0 && (
          <Section id={id("services")} labelledBy={id("services-title")} tone="sand">
            <Container>
              <SectionHeader
                id={id("services-title")}
                lines={[page.servicesLine1, page.servicesLine2]}
              />
              <SectorServices services={services} />
              {scene.amenitiesTitle && amenities.length > 0 && (
                <div className="mt-16 md:mt-28">
                  <h3 className="text-small font-semibold text-accent">{scene.amenitiesTitle}</h3>
                  <ul className="mt-5 grid grid-cols-2 gap-x-8 md:grid-cols-3">
                    {amenities.map((amenity) => (
                      <li key={amenity.id} className="border-t border-line py-4 text-body">
                        {pick(copy, `amenities.${amenity.labelKey}`)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Container>
          </Section>
        )}

        {DEMO_CONTENT && (
          <Section id={id("process")} labelledBy={id("process-title")} tone="dark">
            <Container>
              <SectionHeader id={id("process-title")} lines={[page.processLine1, page.processLine2]} />
              <SectorProcess steps={page.process} />
            </Container>
          </Section>
        )}

        {page.gallery && pictures.length > 0 && (
          <Section id={id("gallery")} labelledBy={id("gallery-title")} tone="light">
            <Container>
              <SectionHeader id={id("gallery-title")} lines={[page.galleryTitle ?? ""]} />
              <Gallery
                className="mt-12 md:mt-16"
                label={page.galleryTitle ?? ""}
                items={pictures.map((shot, index) => ({
                  src: shot.picture,
                  clip: shot.clip,
                  phoneClip: shot.phoneClip,
                  title: page.gallery?.[index]?.title,
                  alt: page.gallery?.[index]?.alt ?? "",
                }))}
                previousLabel={controls("previous")}
                nextLabel={controls("next")}
                playLabel={controls("play")}
                pauseLabel={controls("pause")}
                statusTemplate={controls.raw("status")}
              />
            </Container>
          </Section>
        )}

        {DEMO_CONTENT && (
          <Section id={id("questions")} labelledBy={id("questions-title")} tone="sand">
            <Container>
              <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
                <SectionHeader
                  id={id("questions-title")}
                  layout="stack"
                  className="lg:col-span-5"
                  lines={[pages("common.questionsLine1"), pages("common.questionsLine2")]}
                  body={pages("common.questionsBody")}
                  action={<Button href={contact}>{pages("common.contact")}</Button>}
                />
                <div className="lg:col-span-7">
                  <Questions name={id("questions")} items={page.questions} />
                </div>
              </div>
            </Container>
          </Section>
        )}

      </Reveal>

      <NextSector
        href={sectorPath(next.section)}
        label={pages("common.next")}
        name={nav(next.labelKey)}
        picture={sectorOpenings[next.section].wide.poster}
      />
    </>
  );
}
