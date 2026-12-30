import { hl } from "@/src/components/website/hl";
import PageHero from "@/src/components/website/page-hero";
import { T } from "@/src/components/website/site-text";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, FileText } from "lucide-react";
import { listPublishedBlogs } from "@/src/lib/admin-blog";
import { fetchPublicSectionHeader } from "@/src/lib/website-section-headers";
import { stripHtml } from "@/src/lib/html-content";
import { buildWebsiteMetadata, websiteOgImages } from "@/src/lib/website-og";
import { BlogCardThumbnail } from "@/src/components/website/blog-image-modal";

export const metadata: Metadata = buildWebsiteMetadata({
  title: { absolute: "Agentic AI Blog | Enterprise AI Trends & Expert Insights | WiiZ" },
  description: "Discover expert articles on Agentic AI, multi-agent systems, AI governance, observability, security, and enterprise AI adoption. Learn how organizations are transforming with AI-driven Agentification.",
  path: "/blog",
  image: websiteOgImages.blog,
});

function formatDate(dateString: string) {

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(dateString));
}

function truncate(text: string, maxLength: number) {
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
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

export default async function BlogPage() {
  try {
    const [rows, header] = await Promise.all([
      listPublishedBlogs(),
      fetchPublicSectionHeader("BLOG").catch(() => null),
    ]);
    const featuredPost = rows[0] ?? null;
    const secondaryPosts = rows.slice(1);

    return (
      <main className="bg-white text-[var(--wz-navy)] font-sans">
        <PageHero center eyebrow={header?.badgeText} title={header?.heading || "Ideas, product notes, and practical AI stories from the WiiZ team."} text={header?.description} />

        <section className="bg-[var(--wz-soft)] px-4 py-8 sm:px-6 lg:px-16 lg:py-12">
          <div className="mx-auto container px-0 sm:px-6 lg:px-8">
            {rows.length === 0 ? (
              <div className="rounded-[2rem] border border-[var(--wz-line)] bg-[var(--wz-soft)] px-6 py-14 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[var(--wz-line)] bg-[var(--wz-soft)]">
                  <FileText className="h-7 w-7 text-[var(--wz-blue2)]" />
                </div>
                <h2 className="mt-6 text-2xl font-semibold"><T k="blog.6cc50f78" d={"No blog posts yet"} hl /></h2>
                <p className="mt-3 text-[var(--wz-mute)]"><T k="blog.3357218a" d={"Publish a post from the admin panel and it will appear here."} /></p>
              </div>
            ) : (
              <div className="space-y-10">
                {featuredPost ? (
                  <Link
                    href={`/blog/${featuredPost.slug}`}
                    className="group grid gap-6 overflow-hidden rounded-2xl md:rounded-3xl border border-[var(--wz-line)] bg-white shadow-[0_14px_36px_rgba(14,30,69,0.10)] lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]"
                  >
                    <div className="flex flex-col justify-between p-4 md:p-10">
                      <div>
                        <div className="flex items-center gap-3 text-sm text-[var(--wz-mute)]">
                          <span className="inline-flex rounded-full border border-[var(--wz-line)] bg-[var(--wz-soft)] px-3 py-1"><T k="blog.0dbe260e" d={"Featured story"} /></span>
                          <span className="inline-flex items-center gap-2">
                            <CalendarDays className="h-4 w-4" />
                            {formatDate(featuredPost.updatedAt)}
                          </span>
                        </div>
                        <h2 className="mt-6 text-3xl font-semibold leading-tight text-[var(--wz-navy)] md:text-2xl xl:text-4xl">
                          {hl(featuredPost.title)}
                        </h2>
                        <p className="mt-5 max-w-2xl text-base xl:leading-8 leading-6 text-[var(--wz-mute)] md:text-lg">
                          {featuredPost.shortDescription || stripHtml(featuredPost.content).slice(0, 220)}
                        </p>
                      </div>
                      <div className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[var(--wz-blue2)]"><T k="blog.e68512f9" d={"Read article"} /><ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                      </div>
                    </div>

                    <div className="relative aspect-[3/2] md:min-h-[300px] overflow-hidden bg-white lg:aspect-[16/10] lg:self-center">
                      {getBlogImageUrl(featuredPost.filepath) ? (
                        <BlogCardThumbnail
                          src={getBlogImageUrl(featuredPost.filepath) ?? ""}
                          alt={featuredPost.title}
                          title={featuredPost.title}
                          aspectRatioClassName="h-full min-h-[260px] md:min-h-[300px] aspect-[3/2] lg:aspect-[16/10]"
                        />
                      ) : (
                        <div className="flex h-full items-end bg-white p-8">
                          <div className="rounded-[1.5rem] border border-white/10 bg-black/15 px-5 py-4 backdrop-blur-sm">
                            <div className="text-xs capitalize tracking-[0.08em] text-[var(--wz-blue2)]"><T k="blog.f5fd0f38" d={"WiiZ Blog"} /></div>
                            <div className="mt-3 text-2xl font-semibold text-[var(--wz-navy)]"><T k="blog.d0079692" d={"Fresh updates and practical thinking"} /></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </Link>
                ) : null}

                {secondaryPosts.length ? (
                  <div>
                    <div className="mb-6 flex items-center justify-between gap-4">
                      <h2 className="text-2xl font-semibold md:text-3xl"><T k="blog.ae4fa9b8" d={"Latest Articles"} hl /></h2>
                      <div className="h-px flex-1 bg-[var(--wz-tint)]" />
                    </div>
                    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                      {secondaryPosts.map((post) => (
                        <Link
                          key={post.id}
                          href={`/blog/${post.slug}`}
                          className="group flex h-full flex-col overflow-hidden rounded-2xl md:rounded-3xl border border-[var(--wz-line)] bg-[var(--wz-soft)] transition-transform duration-300 hover:-translate-y-1"
                        >
                          <div className="relative overflow-hidden bg-white">
                            {getBlogImageUrl(post.filepath) ? (
                              <BlogCardThumbnail
                                src={getBlogImageUrl(post.filepath) ?? ""}
                                alt={post.title}
                                title={post.title}
                                aspectRatioClassName="aspect-[16/10]"
                              />
                            ) : (
                              <div className="flex aspect-[16/10] items-end p-6">
                                <div className="rounded-full border border-[var(--wz-line)] bg-[var(--wz-tint)] px-4 py-2 text-xs capitalize tracking-[0.08em] text-[var(--wz-mute)]"><T k="blog.483bf207" d={"Published"} /></div>
                              </div>
                            )}
                          </div>
                          <div className="flex flex-1 flex-col p-6">
                            <div className="flex items-center gap-2 text-xs capitalize tracking-[0.08em] text-[var(--wz-mute)]">
                              <CalendarDays className="h-4 w-4" />
                              {formatDate(post.updatedAt)}
                            </div>
                            <h3 className="mt-4 text-2xl font-semibold leading-tight text-[var(--wz-navy)]">
                              {truncate(post.title, 70)}
                            </h3>
                            <p className="mt-4 line-clamp-3 text-sm leading-7 text-[var(--wz-mute)]">
                              {truncate(post.shortDescription || stripHtml(post.content), 141)}
                            </p>
                            <div className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-semibold text-[var(--wz-blue2)]"><T k="blog.350ba67e" d={"Explore post"} /><ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </section>
      </main>
    );
  } catch (error) {
    return (
      <main className="bg-white px-4 py-20 text-[var(--wz-navy)] sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl rounded-2xl md:rounded-3xl border border-rose-400/20 bg-rose-500/10 px-6 py-10 text-center">
          <h1 className="text-2xl font-semibold"><T k="blog.73456190" d={"Unable to load blog posts"} hl /></h1>
          <p className="mt-3 text-[var(--wz-mute)]">
            {error instanceof Error ? error.message : <T k="blog.4949cd28" d={"Unable to load blogs."} />}
          </p>
        </div>
      </main>
    );
  }
}
