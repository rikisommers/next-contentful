import { useEffect, useState, useSyncExternalStore, type MouseEvent } from "react";
import type { GetStaticProps } from "next";
import { useRouter } from "next/router";
import Layout from "../components/layout";
import ScrollContainer from "../components/utils/scroll-container";
import SEOMeta from "../components/seo/seo-meta";
import { useSite } from "../components/context/siteContext";
import { REVALIDATE_SECONDS, getGlobalProps } from "../lib/contentful/global";
import { isEnabled } from "../lib/flags";
import { getTaggedArticles } from "../lib/contentful/api";
import { chat, isStreaming } from "../lib/chat";
import type { ArticleSummary } from "../lib/blocks/types";

interface AskProps {
  /** The newest case studies, shown on the page before any question. */
  recent: ArticleSummary[];
}

const IS_DEV = process.env.NODE_ENV === "development";

/** A phone, as the sidebar reckons it: the chat is this page's screen. */
const NARROW = "(max-width: 40rem)";
const subscribeNarrow = (onChange: () => void) => {
  const media = matchMedia(NARROW);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

/** A same-site link followed from a tile goes through the router, so the chat keeps its state. */
function useRoutedLinks() {
  const router = useRouter();
  return (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.nativeEvent.composedPath().find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement && !!n.href);
    if (!link || link.target === "_blank") return;
    const url = new URL(link.href);
    if (url.origin !== location.origin) return;
    event.preventDefault();
    router.push(url.pathname + url.search + url.hash);
  };
}

/** The page before any question: the About content (from the CMS profile) and the newest work, as tiles. */
function AboutTiles({ recent }: AskProps) {
  const profile = useSite();
  const details = [profile.jobTitle, profile.location, profile.availability].filter(Boolean).join(" · ");
  return (
    <pf-canvas layout="grid" label="About">
      {(profile.summary || profile.headline) && (
        <pf-card data-span="2" card-title="About" title-size="h2">
          <p className="m-0">{profile.summary ?? profile.headline}</p>
        </pf-card>
      )}
      {details && (
        <pf-card card-title="Details" title-size="h2" variant="outline">
          <p className="m-0">{details}</p>
        </pf-card>
      )}
      {profile.skills.length > 0 && (
        <pf-card data-span="full" card-title="Skills" title-size="h2" variant="outline">
          <pf-chip-group label="Skills">
            {profile.skills.map((skill) => (
              <pf-chip key={skill}>{skill}</pf-chip>
            ))}
          </pf-chip-group>
        </pf-card>
      )}
      {recent.map((a) => (
        <pf-card key={a.slug} card-title={a.title ?? a.slug} subtitle={a.client ?? a.subtitle} title-size="h2" href={`/articles/${a.slug}`}>
          {a.img?.url && !a.img.contentType?.startsWith("video/") && (
            // eslint-disable-next-line @next/next/no-img-element -- a slotted Contentful image, sized by the Images API
            <img slot="media" src={`${a.img.url}?w=640&fm=webp&q=70`} alt="" loading="lazy" width={640} height={360} className="object-cover w-full h-full" />
          )}
          {a.client && a.subtitle && <p className="m-0">{a.subtitle}</p>}
        </pf-card>
      ))}
    </pf-canvas>
  );
}

/**
 * The canvas page (the live chat, #172): there when the `chat` flag is on, and in development as
 * the mock-up. On a wide window it shows
 * the answer picked in the chat (in the app sidebar) as tiles, or, before any question, the About
 * content and the newest work. On a phone it is the chat's own screen: the chat fills it and
 * answers are drawn inside their messages.
 */
export default function Ask({ recent }: AskProps) {
  const state = useSyncExternalStore(chat.subscribe, () => chat.state, () => chat.state);
  const narrow = useSyncExternalStore(subscribeNarrow, () => matchMedia(NARROW).matches, () => false);
  const [ready, setReady] = useState(false);
  const onClick = useRoutedLinks();
  const profile = useSite();

  useEffect(() => {
    // Properties go on defined elements only: render the answer once its element is registered.
    Promise.all([
      import("../elements/site/pf-answer"),
      import("../elements/site/pf-chat"),
      import("pf-elements/pf-chip"),
    ]).then(() => setReady(true));
  }, []);

  const answer = state.answers.find((a) => a.id === state.selected);
  const title = narrow ? "Ask" : answer ? answer.question : `About ${profile.name}`;

  return (
    <Layout>
      <SEOMeta title="Ask" description="Ask about the work: answers drawn with the site's own components." noindex />
      <ScrollContainer>
        <main id="main-content" className="flex flex-col gap-6 py-32 mx-auto w-[min(72rem,calc(100%-3rem))]" onClick={onClick}>
          <h1 className="text-3xl font-bold">{title}</h1>
          {narrow ? (
            <div className="h-[calc(100dvh-16rem)] min-h-[24rem]">{ready && <pf-chat />}</div>
          ) : answer && ready ? (
            <>
              <pf-answer
                messages={answer.all.slice(0, answer.applied)}
                articles={answer.articles}
                catalog-id={answer.catalogId}
                layout="grid"
                loading={isStreaming(answer)}
                onpf-issues={(e) => chat.setIssues(answer.id, e.detail)}
              />
              {IS_DEV && answer.issues.length > 0 && !isStreaming(answer) && (
                <pf-message type="warning" heading="Left out by grounding (development only)">
                  <ul className="pl-5 m-0 list-disc">
                    {answer.issues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                </pf-message>
              )}
              <p>
                <button type="button" className="underline" onClick={() => chat.select(null)}>
                  Back to About
                </button>
              </p>
            </>
          ) : (
            <AboutTiles recent={recent} />
          )}
        </main>
      </ScrollContainer>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps<AskProps> = async () => {
  if (!IS_DEV && !isEnabled("chat")) return { notFound: true };
  const recent = (await getTaggedArticles()).slice(0, 3);
  return { props: { recent, ...(await getGlobalProps()) }, revalidate: REVALIDATE_SECONDS };
};
