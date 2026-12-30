import { T } from "@/src/components/website/site-text";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays } from "lucide-react";
import { getPublishedBlogBySlug } from "@/src/lib/admin-blog";
import { normalizeRichHtml, stripHtml } from "@/src/lib/html-content";
import { buildWebsiteMetadata, websiteOgImages } from "@/src/lib/website-og";
import { BlogArticleContent, BlogInteractiveImage } from "@/src/components/website/blog-image-modal";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function getBlogImageUrl(filepath: string | null) {
  if (!filepath) {
    return null;
  }

  const [folder, fileName] = filepath.split("/");
  if (!folder || !fileName) {
    return null;
  }

  return `/api/media/${folder}/${fileName}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const row = await getPublishedBlogBySlug(slug);

  if (!row) {
    return {
      title: "Blog Post Not Found",
    };
  }

  const description = row.shortDescription || stripHtml(row.content).slice(0, 160);
  const imageUrl = getBlogImageUrl(row.filepath);

  return buildWebsiteMetadata({
    title: row.title,
    description,
    path: `/blog/${slug}`,
    image: imageUrl ? { url: imageUrl } : websiteOgImages.blog,
    type: "article",
  });
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const row = await getPublishedBlogBySlug(slug);

  if (!row) {
    notFound();
  }

  const imageUrl = getBlogImageUrl(row.filepath);
  const contentHtml = normalizeRichHtml(row.content);

  return (
    <main className="bg-white text-[var(--wz-navy)] font-sans">
      <section className="relative overflow-hidden px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="relative mx-auto container px-0 sm:px-6 lg:px-8">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--wz-line)] bg-[var(--wz-soft)] px-4 py-2 text-sm text-[var(--wz-mute)] transition hover:bg-[var(--wz-tint)] hover:text-[var(--wz-blue)]"
          >
            <ArrowLeft className="h-4 w-4" /><T k="blog-article.894876f6" d={"Back to blog"} /></Link>

          <article className="mt-10">
            <div className="grid gap-6 md:grid-cols-2 md:gap-10">
              <div className="md:flex md:flex-col md:justify-center">
                <div className="flex items-center gap-3 text-sm text-[var(--wz-mute)]">
                  <span className="inline-flex rounded-full border border-[var(--wz-line)] bg-[var(--wz-soft)] px-3 py-1"><T k="blog-article.483bf207" d={"Published"} /></span>
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" />
                    {formatDate(row.updatedAt)}
                  </span>
                </div>
                <h1 className="mt-6 text-3xl font-bold leading-tight md:text-4xl xl:text-5xl">{row.title}</h1>
                {row.shortDescription ? (
                  <p className="mt-6 text-lg leading-8 text-[var(--wz-mute)] md:text-xl">
                    {row.shortDescription}
                  </p>
                ) : null}
              </div>

              {imageUrl ? (
                <BlogInteractiveImage
                  src={imageUrl}
                  alt={row.title}
                  title={row.title}
                  aspectRatioClassName="aspect-[3/2] sm:aspect-[16/9] md:aspect-[4/3] xl:aspect-[16/10] md:min-h-[300px] md:self-center"
                />
              ) : (
                <div className="relative aspect-[3/2] md:min-h-[300px] overflow-hidden rounded-2xl md:rounded-3xl border border-[var(--wz-line)] bg-[var(--wz-soft)] sm:aspect-[16/9] md:aspect-[4/3] md:self-center xl:aspect-[16/10]">
                  <div className="flex h-full items-end bg-white p-8">
                    <div className="rounded-[1.5rem] border border-white/10 bg-black/15 px-5 py-4 backdrop-blur-sm">
                      <div className="text-xs capitalize tracking-[0.08em] text-[var(--wz-blue2)]"><T k="blog-article.f5fd0f38" d={"WiiZ Blog"} /></div>
                      <div className="mt-3 text-2xl font-semibold text-[var(--wz-navy)]">{row.title}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-10 overflow-hidden rounded-2xl md:rounded-3xl border border-[var(--wz-line)] bg-[var(--wz-soft)] px-6 py-8 md:px-10 md:py-10">
              <BlogArticleContent
                html={contentHtml}
                className="mx-auto text-base leading-8 text-[var(--wz-mute)] [&>*+*]:mt-4 [&_.ql-align-center]:text-center [&_.ql-align-justify]:text-justify [&_.ql-align-right]:text-right [&_a]:text-[var(--wz-navy)] [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--wz-line)] [&_blockquote]:pl-4 [&_img]:h-auto [&_img]:max-w-full [&_img]:cursor-pointer [&_img]:rounded-xl [&_img]:transition-transform [&_img]:duration-200 hover:[&_img]:scale-[1.01] [&_li]:ml-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_p]:min-h-[1.75rem] [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:space-y-2"
              />
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}
