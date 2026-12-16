import Image from "next/image";
import Link from "next/link";
import { getTaggedArticles } from "../../../lib/contentful/api";
import { coverTransition, isPhoto } from "../_components/case-study";
import { requireLab } from "../_components/load";
// Its own module: client.tsx also carries PostBody, which the grid doesn't need.
import { CardCover } from "../_components/card-cover";

export const revalidate = 300;
export const metadata = { title: "Work (App Router lab)" };

/**
 * The work grid as a server component: no JavaScript of its own. Each card's image carries the
 * view transition name its case study's cover uses, so opening one morphs the image.
 */
export default async function WorkPage() {
  requireLab();
  const articles = await getTaggedArticles();
  return (
    <main id="main-content" className="px-8 pt-32 pb-16">
      <h1 className="mb-8 text-4xl">Work</h1>
      <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => (
          <li key={article.slug}>
            {/* scroll={false}: the grid stays where it was under the modal (the App Router scrolls to new segments). */}
            <Link href={`/lab/work/${article.slug}`} scroll={false} className="flex flex-col gap-3">
              {isPhoto(article.img) && (
                <CardCover name={coverTransition(article.slug!)} href={`/lab/work/${article.slug}`}>
                  <Image
                    src={article.img.url}
                    alt=""
                    width={article.img.width ?? 800}
                    height={article.img.height ?? 600}
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover w-full rounded-lg aspect-[4/3]"
                  />
                </CardCover>
              )}
              <span className="text-lg">{article.title}</span>
              {article.subtitle && <span className="text-sm text-[var(--subtext-color)]">{article.subtitle}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
