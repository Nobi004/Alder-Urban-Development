import { getImageProps } from "next/image";
import { getLocale } from "next-intl/server";
import { localeDirection, type Locale } from "@/i18n/routing";
import { heroMedia } from "@/lib/config/site";
import { HeroVideo } from "./HeroVideo";

const PHONE = "(max-width: 767px)";

/**
 * The hero's picture layer: a still that paints at once, and the loop on top of
 * it when motion is welcome. The browser picks the phone or the wide still
 * itself, so only one is downloaded.
 */
export async function HeroMedia() {
  const wide = heroMedia[localeDirection[(await getLocale()) as Locale]];
  const { phone } = heroMedia;

  const shared = { alt: "", sizes: "100vw" };
  const { props: phoneProps } = getImageProps({
    ...shared,
    src: phone.poster,
    width: 720,
    height: 1280,
  });
  const { props } = getImageProps({
    ...shared,
    src: wide.poster,
    width: 1920,
    height: 1080,
    loading: "eager",
    fetchPriority: "high",
  });

  return (
    <>
      <picture>
        <source media={PHONE} srcSet={phoneProps.srcSet} sizes="100vw" />
        <img
          {...props}
          alt=""
          className="absolute inset-0 size-full object-cover object-[72%_50%] max-md:h-[74%] max-md:object-center rtl:object-[28%_50%]"
        />
      </picture>
      <HeroVideo wide={wide} phone={phone} phoneQuery={PHONE} />
    </>
  );
}
