export const dynamic = 'force-dynamic'
import { MetadataRoute } from 'next'
import prisma from '@/lib/prisma/client'
import { safeDbQuery } from '@/lib/prisma/safe-query'
import { toolsRegistry } from '@/lib/tools-registry'
import { BUILTIN_BLOG_POSTS } from '@/lib/blogs-data'

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://devigo.cloud'

// Exclude duplicate alias routes and doorway clones from sitemap so every indexed URL carries unique value
const EXCLUDED_SITEMAP_TOOLS = new Set([
  "qr-tools/url",
  "qr-tools/text",
  "qr-tools/email",
  "qr-tools/wifi",
  "qr-tools/phone",
  "qr-tools/vcard",
  "qr-tools/location",
  "qr-tools/qr-generator",
  "audio-tools/change-volume",
  "audio-tools/change-speed",
  "ai-tools/ai-detector",
])

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  // 1. Core Pages
  const coreRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/tools`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${baseUrl}/blog`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.85 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: 'monthly', priority: 0.85 },
    { url: `${baseUrl}/tutorials`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/help`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/faqs`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/pricing`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/creators`, lastModified: now, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${baseUrl}/education`, lastModified: now, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${baseUrl}/business`, lastModified: now, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${baseUrl}/careers`, lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
  ]

  // 2. Category Hub Pages
  const categoryHubRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/seo-tools`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${baseUrl}/pdf-tools`, lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${baseUrl}/image-tools`, lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${baseUrl}/video-tools`, lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${baseUrl}/audio-tools`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/ai-tools`, lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${baseUrl}/qr-tools`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/converters`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/text-tools`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/dev-tools`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/color-tools`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/color-tools/color-palette`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
  ]

  // 3. Canonical Legal & Compliance Pages (Mandatory for AdSense Approval, Deduplicated)
  const legalRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/legal/privacy-policy`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/legal/terms-of-service`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/legal/cookie-policy`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${baseUrl}/legal/refund-policy`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/legal/disclaimer`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
  ]

  // 4. Canonical Dynamic Tools from Registry
  const toolRoutes: MetadataRoute.Sitemap = []
  Object.keys(toolsRegistry).forEach(category => {
    Object.keys(toolsRegistry[category]).forEach(slug => {
      if (EXCLUDED_SITEMAP_TOOLS.has(`${category}/${slug}`)) return
      toolRoutes.push({
        url: `${baseUrl}/${category}/${slug}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.9,
      })
    })
  })

  // 5. All High-Value Editorial Blog Posts (Baseline Builtin + DB Posts)
  const blogUrlMap = new Map<string, MetadataRoute.Sitemap[number]>()

  BUILTIN_BLOG_POSTS.forEach((post) => {
    blogUrlMap.set(post.slug, {
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: 'weekly',
      priority: 0.85,
    })
  })

  const dbPosts = await safeDbQuery(
    () => prisma.blogPost.findMany({
      where: { isPublished: true },
      select: { slug: true, updatedAt: true },
      take: 200,
    }),
    []
  )

  dbPosts.forEach((post) => {
    blogUrlMap.set(post.slug, {
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: post.updatedAt,
      changeFrequency: 'weekly',
      priority: 0.85,
    })
  })

  const blogRoutes = Array.from(blogUrlMap.values())

  return [...coreRoutes, ...categoryHubRoutes, ...legalRoutes, ...toolRoutes, ...blogRoutes]
}
