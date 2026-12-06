import { useState } from "react";
import type { GetStaticProps } from "next";
import Layout from "../components/layout";
import ScrollContainer from "../components/utils/scroll-container";
import SEOMeta from "../components/seo/seo-meta";
import { useSite } from "../components/context/siteContext";
import { getSocialImageEntries, type SocialImageEntry } from "../lib/contentful/api";
import { getGlobalProps } from "../lib/contentful/global";
import {
  FOCUS_AREAS,
  SOCIAL_FORMATS,
  SOCIAL_FORMAT_IDS,
  isCroppable,
  isFocusArea,
  isTooSmall,
  socialImage,
  type FocusArea,
} from "../lib/social-images";

/** One case study's image in every social format, with a focus picker and download links. */
function EntryImages({ entry }: { entry: SocialImageEntry }) {
  const profile = useSite();
  const saved: FocusArea = isFocusArea(entry.socialFocus) ? entry.socialFocus : "center";
  const [focus, setFocus] = useState<FocusArea>(saved);
  const asset = entry.img ?? undefined;
  const note = !asset
    ? "No image: every format uses the text card."
    : !isCroppable(asset)
      ? `Not croppable (${asset.contentType ?? "unknown type"}): every format uses the text card.`
      : `Source ${asset.width ?? "?"}x${asset.height ?? "?"}.`;

  return (
    <section className="flex flex-col gap-4 py-8 border-t border-[var(--subtext-color)]/20">
      <div className="flex flex-wrap gap-4 justify-between items-baseline">
        <div>
          <h2 className="text-2xl font-bold">{entry.title ?? entry.slug}</h2>
          <p className="text-sm text-[var(--subtext-color)]">
            /{entry.slug} {entry.protected && "· protected"} · {note}
          </p>
        </div>
        {asset && isCroppable(asset) && (
          <label className="flex gap-2 items-center text-sm">
            Focus {focus === saved ? "(saved in Contentful)" : `(preview only; saved: ${saved})`}
            <select
              value={focus}
              onChange={(e) => setFocus(e.target.value as FocusArea)}
              className="px-2 py-1 rounded bg-[var(--surface1)] text-[var(--text-color)]"
            >
              {FOCUS_AREAS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="flex flex-wrap gap-6 items-end">
        {SOCIAL_FORMAT_IDS.map((id) => {
          const format = SOCIAL_FORMATS[id];
          const image = socialImage(id, {
            asset,
            focus,
            title: entry.title ?? undefined,
            name: profile.name,
            subtitle: entry.subtitle ?? undefined,
          });
          const upscaled = asset && isCroppable(asset) && isTooSmall(asset, format);
          return (
            <figure key={id} className="flex flex-col gap-2" style={{ width: Math.round((format.width / format.height) * 220) }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- previews of external crops at fixed sizes */}
              <img
                src={image.url}
                alt={`${entry.title ?? entry.slug}: ${format.label}`}
                width={format.width}
                height={format.height}
                loading="lazy"
                className="w-full h-auto rounded border border-[var(--subtext-color)]/20"
              />
              <figcaption className="text-xs text-[var(--subtext-color)]">
                <strong className="block text-[var(--text-color)]">
                  {format.label} {format.width}x{format.height}
                </strong>
                {format.usedFor.join(", ")}
                <span className="block">
                  {image.source === "crop" ? "Cropped from the image" : upscaled ? "Text card: image too small" : "Text card"} ·{" "}
                  <a href={image.url} target="_blank" rel="noreferrer" className="underline">
                    open
                  </a>
                </span>
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Social images for every case study (lib/social-images.ts): LinkedIn, Bluesky, YouTube and
 * Instagram sizes, cropped by the Contentful Images API. Development only: a deployed site returns 404.
 */
const SocialPage = ({ entries }: { entries: SocialImageEntry[] }) => (
  <Layout>
    <SEOMeta title="Social images" description="Social image sizes for each case study." noindex />
    <ScrollContainer>
      <div className="flex flex-col gap-4 px-16 py-32">
        <h1 className="text-4xl font-bold">Social images</h1>
        <p className="max-w-3xl text-[var(--subtext-color)]">
          Each case study&apos;s main image, cropped by Contentful for LinkedIn, Bluesky, YouTube and Instagram. Images smaller than a
          format, videos and SVGs fall back to a text card. Pick a focus area to change the crop.
        </p>
        {entries.map((entry) => (
          <EntryImages key={entry.slug} entry={entry} />
        ))}
      </div>
    </ScrollContainer>
  </Layout>
);

export const getStaticProps: GetStaticProps = async () => {
  if (process.env.NODE_ENV !== "development") return { notFound: true };
  const [entries, globalProps] = await Promise.all([getSocialImageEntries(), getGlobalProps()]);
  return { props: { entries, ...globalProps } };
};

export default SocialPage;
