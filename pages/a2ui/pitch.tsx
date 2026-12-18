import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { GetStaticProps } from "next";
import Layout from "../../components/layout";
import ScrollContainer from "../../components/utils/scroll-container";
import SEOMeta from "../../components/seo/seo-meta";
import PostBody from "../../components/post/post-body";
import { getGlobalProps } from "../../lib/contentful/global";
import { getTaggedArticles } from "../../lib/contentful/api";
import { catalogId } from "../../lib/a2ui/catalog";
import { answerToMessages } from "../../lib/a2ui/agent";
import { MAX_JOB_AD_LENGTH, MAX_NOTE_LENGTH, MAX_PITCH_BLOCKS, checkMatches, type PitchMatch } from "../../lib/a2ui/pitch";
import { applyMessages, type A2uiMessage, type ComponentInstance, type Issue } from "../../lib/a2ui/surface";
import { blocksFromA2ui } from "../../lib/blocks/from-a2ui";
import type { ArticleSummary } from "../../lib/blocks/types";

interface PitchGeneratorProps {
  articles: Record<string, ArticleSummary>;
  id: string;
}

interface Generated {
  role: string;
  company: string;
  matches: PitchMatch[];
  surfaceId: string;
  /** The page's blocks (without the Page root), in order. */
  blocks: ComponentInstance[];
}

/** A short label for a block in the review list. */
function blockLabel(c: ComponentInstance): string {
  const text = [c.title, c.statement, c.markdown, c.text, c.overview].find((v) => typeof v === "string") as string | undefined;
  return text ? `${c.component}: ${text.replace(/__/g, "").slice(0, 70)}${text.length > 70 ? "…" : ""}` : c.component;
}

const field = "w-full px-3 py-2 rounded-lg border border-[var(--subtext-color)]/30 bg-transparent";

/**
 * The tailored pitch generator: paste a job ad, get a page of catalog blocks that matches each
 * requirement to published work. Review what it understood and the evidence, drop blocks, then
 * copy the messages. Development only: 404 when deployed.
 */
export default function PitchGenerator({ articles, id }: PitchGeneratorProps) {
  useEffect(() => {
    import("../../elements/components/pf-accordion");
  }, []);
  const [jobAd, setJobAd] = useState("");
  const [note, setNote] = useState("");
  const [nameCompany, setNameCompany] = useState(true);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [pitch, setPitch] = useState<Generated | null>(null);
  const [dropped, setDropped] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState("");

  const generate = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus("Reading the ad and matching it to the work… this can take a minute.");
    try {
      const res = await fetch("/api/a2ui/pitch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobAd, note, nameCompany }),
      });
      const body = (await res.json()) as Partial<Generated> & { messages?: A2uiMessage[]; error?: string };
      if (!res.ok || !body.messages) throw new Error(body.error ?? String(res.status));
      const update = body.messages.find((m) => "updateComponents" in m);
      const blocks = update && "updateComponents" in update ? update.updateComponents.components.filter((c) => c.id !== "root") : [];
      setPitch({ role: body.role ?? "", company: body.company ?? "", matches: body.matches ?? [], surfaceId: body.surfaceId ?? "pitch", blocks });
      setDropped(new Set());
      setStatus("");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const known = useMemo(() => new Set(Object.keys(articles)), [articles]);
  const matches = useMemo(() => checkMatches(pitch?.matches ?? [], known), [pitch, known]);
  const messages = useMemo(
    () => (pitch ? answerToMessages({ blocks: pitch.blocks.filter((b) => !dropped.has(b.id)) }, pitch.surfaceId, id, MAX_PITCH_BLOCKS) : []),
    [pitch, dropped, id]
  );
  const { blocks, issues } = useMemo(() => {
    const found: Issue[] = [];
    const surface = pitch ? applyMessages(messages, found)[pitch.surfaceId] : undefined;
    return { blocks: surface ? blocksFromA2ui(surface, { catalogId: id, articles }, found) : [], issues: found };
  }, [pitch, messages, id, articles]);

  const toggle = (blockId: string) =>
    setDropped((prev) => {
      const next = new Set(prev);
      if (next.has(blockId)) next.delete(blockId);
      else next.add(blockId);
      return next;
    });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(messages, null, 2));
      setCopied("Copied.");
    } catch {
      setCopied("Copy failed: select the messages below instead.");
    }
  };

  const gaps = matches.filter((m) => m.gap).length;

  return (
    <Layout>
      <SEOMeta title="Pitch generator" description="Build a pitch page for a job ad from published work." noindex />
      <ScrollContainer>
        <main id="main-content" className="flex flex-col gap-8 py-32">
          <div className="flex flex-col gap-4 mx-auto w-[min(75ch,calc(100%-4rem))]">
            <h1 className="text-4xl font-bold">Pitch generator</h1>
            <p className="text-[var(--subtext-color)]">
              Paste a job ad. The agent lists what the role needs, matches each requirement to published work (or marks a gap), and builds a page. Nothing is saved or sent.
            </p>
            <form onSubmit={generate} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span>Job ad</span>
                <textarea value={jobAd} onChange={(e) => setJobAd(e.target.value)} maxLength={MAX_JOB_AD_LENGTH} rows={10} className={field} />
              </label>
              <label className="flex flex-col gap-1">
                <span>Note for the agent (optional)</span>
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_NOTE_LENGTH} placeholder="e.g. Lead with the design system work" className={field} />
              </label>
              <label className="flex gap-2 items-center">
                <input type="checkbox" checked={nameCompany} onChange={(e) => setNameCompany(e.target.checked)} />
                <span>Name the company on the page</span>
              </label>
              <button type="submit" disabled={busy || jobAd.trim().length < 50} className="self-start px-4 py-2 rounded-lg bg-[var(--accent-pri)] disabled:opacity-50">
                {busy ? "Generating…" : "Generate pitch"}
              </button>
            </form>
            <p role="status" className="empty:hidden text-sm">{status}</p>
          </div>

          {pitch && (
            <div className="flex flex-col gap-6 mx-auto w-[min(75ch,calc(100%-4rem))]">
              <section className="flex flex-col gap-2">
                <h2 className="text-2xl font-bold">What it understood</h2>
                <p>
                  <strong>{pitch.role || "No role found"}</strong>
                  {pitch.company ? ` at ${pitch.company}` : " (no company named)"}. {matches.length} requirements, {gaps} without evidence.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="text-left text-[var(--subtext-color)]">
                        <th className="py-2 pr-3">Requirement</th>
                        <th className="py-2 pr-3">Evidence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matches.map((m, i) => (
                        <tr key={i} className="align-top border-t border-[var(--subtext-color)]/20">
                          <td className="py-2 pr-3">
                            {m.requirement}
                            <span className="block text-xs text-[var(--subtext-color)]">{m.kind === "must" ? "Must have" : "Nice to have"}</span>
                          </td>
                          <td className="py-2 pr-3">
                            {m.gap ? (
                              <span className="px-2 py-0.5 text-xs rounded bg-[var(--surface1)]">No evidence{m.slug && !known.has(m.slug) ? ` (unknown case study "${m.slug}")` : ""}</span>
                            ) : (
                              <>
                                <a href={`/articles/${m.slug}`} className="underline">{articles[m.slug]?.title ?? m.slug}</a>: {m.evidence}
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="flex flex-col gap-2">
                <h2 className="text-2xl font-bold">Blocks</h2>
                <p className="text-sm text-[var(--subtext-color)]">Untick a block to leave it out of the page.</p>
                <ul className="flex flex-col gap-1">
                  {pitch.blocks.map((b) => (
                    <li key={b.id}>
                      <label className="flex gap-2 items-start">
                        <input type="checkbox" className="mt-1.5" checked={!dropped.has(b.id)} onChange={() => toggle(b.id)} />
                        <span>{blockLabel(b)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                {issues.length > 0 && (
                  <div className="p-4 rounded-lg bg-[var(--surface1)]">
                    <h3 className="mb-2 text-sm text-[var(--subtext-color)]">Left out by the grounding checks</h3>
                    <ul className="pl-5 text-sm list-disc">
                      {issues.map((issue, i) => (
                        <li key={i}>{issue}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
              <h2 className="text-2xl font-bold">Preview</h2>
            </div>
          )}

          {blocks.length > 0 && <PostBody blocks={blocks} firstHeading="h2" />}

          {pitch && (
            <pf-accordion className="mx-auto w-[min(75ch,calc(100%-4rem))]">
            <pf-accordion-item label="Messages (for saving, once saving exists)">
                <button type="button" onClick={copy} className="px-3 py-1 text-sm rounded-lg border border-[var(--subtext-color)]/30">
                  Copy
                </button>
                <span role="status" className="ml-2 text-sm">{copied}</span>
                <pre className="overflow-x-auto p-4 mt-2 text-xs rounded-lg bg-[var(--surface1)]">{JSON.stringify(messages, null, 2)}</pre>
              </pf-accordion-item>
            </pf-accordion>
          )}
        </main>
      </ScrollContainer>
    </Layout>
  );
}

export const getStaticProps: GetStaticProps<PitchGeneratorProps> = async () => {
  if (process.env.NODE_ENV !== "development") return { notFound: true };
  const list = await getTaggedArticles();
  const articles = Object.fromEntries(list.filter((a) => a.slug).map((a) => [a.slug as string, a]));
  return { props: { articles, id: catalogId(), ...(await getGlobalProps()) } };
};
