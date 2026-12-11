import { notFound } from "next/navigation";
import { getPost, type ContentfulEntry } from "../../../lib/contentful/api";
import { mediaFromContentful } from "../../../lib/blocks/from-contentful";
import { isEnabled } from "../../../lib/flags";
import type { Media } from "../../../lib/blocks/types";

/** Every /lab route 404s unless the spike's flag is on. */
export function requireLab(): void {
  if (!isEnabled("appRouterLab")) notFound();
}

/** A public case study, or a 404 (protected ones stay behind the Pages Router's password gate). */
export async function loadCaseStudy(slug: string): Promise<{ post: ContentfulEntry; cover?: Media }> {
  requireLab();
  const post = await getPost(slug);
  if (!post || post.protected) notFound();
  return { post, cover: mediaFromContentful(post.img) };
}
