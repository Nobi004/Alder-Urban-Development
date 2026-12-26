/**
 * What the public pages show. For every field the rule is the same: published
 * content first, then demo content, and otherwise nothing. Callers hide what
 * comes back empty.
 */
import { cache } from "react";

import type { Career, News } from "@/lib/admin/types";
import {
  getContactRow,
  getLegalRow,
  getPublishedCareers,
  getPublishedNews,
} from "@/lib/api/repository";
import { demoContact } from "@/lib/demo/contact";
import { demoFigures } from "@/lib/demo/figures";
import { demoJobs } from "@/lib/demo/jobs";
import { demoLegal } from "@/lib/demo/legal";
import { demoNews } from "@/lib/demo/news";
import { DEMO_CONTENT } from "./demo-mode";
import { parseLines, parseText, type TextBlock } from "./text";

export { DEMO_CONTENT };

export interface Article {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: TextBlock[];
  image: string | null;
  /** ISO date for `<time>`, or null when unknown. */
  published: string | null;
  /** The same date in the reader's language. */
  date: string;
}

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  description: TextBlock[];
  requirements: string[];
}

export interface LegalText {
  title: string;
  body: TextBlock[];
  /** Sample text, not approved by anyone. */
  draft: boolean;
  /** Empty for sample text. */
  updated: string;
}

export interface ContactDetails {
  address: string;
  phone: string;
  email: string;
  mapUrl: string;
  /** No field in the admin panel yet, so demo only. */
  hours: string;
}

export interface Figure {
  id: string;
  value: string;
  label: string;
}

const EXCERPT_LENGTH = 170;

/**
 * A time from the API with its offset. The backend works in UTC, and some
 * databases return the time without saying so; JavaScript would then read it in
 * the timezone of whichever computer renders the page.
 */
function withOffset(time: string | null): string | null {
  if (!time) return null;
  const local = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(time);
  return local ? `${time.replace(" ", "T")}Z` : time;
}

/** The day it was in Riyadh, where the company is, for readers everywhere. */
function formatDate(time: string | null, locale: string): string {
  const date = new Date(withOffset(time) ?? "");
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(`${locale}-u-ca-gregory-nu-latn`, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Riyadh",
  }).format(date);
}

/** The start of a text, cut at a word. */
function excerptOf(body: string): string {
  const clean = body.trim().replace(/\s+/g, " ");
  if (clean.length <= EXCERPT_LENGTH) return clean;
  const cut = clean.slice(0, EXCERPT_LENGTH);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[.,،؛;:]$/, "")}…`;
}

type NewsRow = Pick<
  News,
  | "id"
  | "slug"
  | "title_en"
  | "title_ar"
  | "body_en"
  | "body_ar"
  | "featured_image_url"
  | "published_at"
>;

function toArticle(row: NewsRow, locale: string): Article {
  const arabic = locale === "ar";
  const body = parseText(arabic ? row.body_ar : row.body_en);
  const opening = body.find((block) => block.kind === "paragraph");
  return {
    id: row.id,
    slug: row.slug,
    title: (arabic ? row.title_ar : row.title_en).trim(),
    excerpt: excerptOf(opening?.kind === "paragraph" ? opening.text : ""),
    body,
    image: row.featured_image_url || null,
    published: withOffset(row.published_at),
    date: formatDate(row.published_at, locale),
  };
}

/** Newest first. One published article replaces the whole demo list. */
export const getNews = cache(async (locale: string): Promise<Article[]> => {
  const published = (await getPublishedNews())
    .map((row) => toArticle(row, locale))
    .filter((article) => article.title);
  if (published.length > 0 || !DEMO_CONTENT) return published;
  return demoNews.map((row) => toArticle(row, locale));
});

/** One published role replaces the whole demo list. */
export const getJobs = cache(async (locale: string): Promise<Job[]> => {
  const arabic = locale === "ar";
  const published = (await getPublishedCareers())
    .map((row: Career) => ({
      id: row.id,
      title: row.title,
      department: row.department,
      location: row.location,
      description: parseText(arabic ? row.description_ar : row.description_en),
      requirements: parseLines(arabic ? row.requirements_ar : row.requirements_en),
    }))
    .filter((job) => job.title.trim());
  if (published.length > 0 || !DEMO_CONTENT) return published;
  return demoJobs.map(({ id, en, ar }) => {
    const { description, requirements, ...facts } = arabic ? ar : en;
    return {
      id,
      ...facts,
      description: parseText(description),
      requirements: parseLines(requirements),
    };
  });
});

/** Published text, else the sample draft, else null. */
export const getLegal = cache(
  async (page: "privacy" | "terms", locale: string): Promise<LegalText | null> => {
    const arabic = locale === "ar";
    const row = await getLegalRow(page);
    const body = (arabic ? row?.body_ar : row?.body_en)?.trim();
    if (row && body) {
      return {
        title: (arabic ? row.title_ar : row.title_en).trim(),
        body: parseText(body),
        draft: false,
        updated: formatDate(row.updated_at, locale),
      };
    }
    if (!DEMO_CONTENT) return null;
    const demo = demoLegal[page];
    return {
      title: arabic ? demo.title_ar : demo.title_en,
      body: parseText(arabic ? demo.body_ar : demo.body_en),
      draft: true,
      updated: "",
    };
  },
);

/** Filled in field by field. */
export async function getContact(locale: string): Promise<ContactDetails> {
  const row = await getContactRow();
  const arabic = locale === "ar";
  const demo = arabic ? demoContact.ar : demoContact.en;
  const either = (real: string | null | undefined, sample: string) =>
    real?.trim() || (DEMO_CONTENT ? sample : "");
  return {
    address: either(arabic ? row?.address_ar : row?.address_en, demo.address),
    phone: either(row?.phone, demoContact.phone),
    email: either(row?.email, demoContact.email),
    // Never a demo map: it would point at somebody else's building.
    mapUrl: /^https?:\/\//.test(row?.map_url ?? "") ? row!.map_url! : "",
    hours: DEMO_CONTENT ? demo.hours : "",
  };
}

/** No admin field yet, so nothing shows when demo content is off. */
export function getFigures(locale: string): Figure[] {
  if (!DEMO_CONTENT) return [];
  const format = new Intl.NumberFormat(`${locale}-u-nu-latn`);
  return demoFigures.map(({ id, value, en, ar }) => ({
    id,
    value: format.format(value),
    label: locale === "ar" ? ar : en,
  }));
}
