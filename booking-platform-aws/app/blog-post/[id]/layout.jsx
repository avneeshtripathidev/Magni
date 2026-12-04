import { cache } from 'react';
import { supabasePublic } from '@/app/utils/supabasePublic';
import { defaultBlogs } from '../data';
import { notFound, permanentRedirect } from 'next/navigation';

export const revalidate = 86400; // 24h ISR on EC2 + Nginx/Cloudflare edge caching

const LEGACY_BLOG_SLUG_REDIRECTS = {
  'how-to-hire-live-band-wedding-india': '/blog-post/live-bands-every-occasion',
  'singer-charges-for-wedding-delhi-mumbai': '/blog-post/cost-to-book-a-singer-for-house-party',
  'dj-vs-live-band-corporate-event-guide': '/blog-post/live-band-vs-dj-wedding-sangeet',
  'how-to-plan-sangeet-night-music': '/blog-post/ultimate-wedding-entertainment-checklist',
  'qawwali-group-booking-cost-in-india': '/blog-post/top-sufi-singers-in-delhi',
};

const getCachedBlogRedirect = cache(async (normalizedId) => {
  if (LEGACY_BLOG_SLUG_REDIRECTS[normalizedId]) {
    return LEGACY_BLOG_SLUG_REDIRECTS[normalizedId];
  }
  try {
    const { data } = await supabasePublic
      .from('seo_blogs')
      .select('slug, seo_cities(slug)')
      .eq('slug', normalizedId)
      .eq('status', 'published')
      .maybeSingle();
    const citySlug = data?.seo_cities?.slug;
    if (data?.slug && citySlug && citySlug !== 'null') {
      return `/city/${citySlug}/blog/${data.slug}`;
    }
  } catch {
    // ignore optional seo_blogs fallback lookup
  }
  return null;
});

const getCachedBlog = cache(async (normalizedId) => {
  const staticBlog = defaultBlogs.find(b => b.slug === normalizedId || b.id === normalizedId);
  if (staticBlog) return staticBlog;

  try {
    const { data } = await supabasePublic.from('blogs').select('id, slug, title, subtitle, img, image_url, updated_at').eq('slug', normalizedId).single();
    if (data) return data;

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(normalizedId)) {
      const { data: dataById } = await supabasePublic.from('blogs').select('id, slug, title, subtitle, img, image_url, updated_at').eq('id', normalizedId).single();
      if (dataById) return dataById;
    }
  } catch (err) {
    console.error('Error fetching blog in layout:', err);
  }
  return null;
});

export async function generateMetadata({ params }) {
  const awaitedParams = await params;
  const { id } = awaitedParams;
  const normalizedId = (id || '').trim();
  const blogData = await getCachedBlog(normalizedId);

  if (!blogData) {
    return {
      title: 'Article Not Found | Magnevents',
      robots: {
        index: false,
        follow: false,
        googleBot: {
          index: false,
          follow: false,
        },
      },
    };
  }

  const title = `${blogData.title} | Magnevents`;
  const description = blogData.subtitle || 'Read the latest insights and artist news from Magnevents.';
  const image = blogData.img || blogData.image_url || '/icon-512.png';
  const canonicalSlug = blogData.slug || normalizedId;

  return {
    title,
    description,
    alternates: {
      canonical: `https://www.magnevents.in/blog-post/${canonicalSlug}`,
    },
    openGraph: {
      title,
      description,
      images: [image],
      url: `https://www.magnevents.in/blog-post/${canonicalSlug}`,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    }
  };
}

export default async function BlogLayout({ children, params }) {
  const awaitedParams = await params;
  const { id } = awaitedParams;
  const normalizedId = (id || '').trim();
  const blogData = await getCachedBlog(normalizedId);

  if (!blogData) {
    const redirectTarget = await getCachedBlogRedirect(normalizedId);
    if (redirectTarget) {
      permanentRedirect(redirectTarget);
    }
    notFound();
  }

  const title = blogData.title;
  const description = blogData.subtitle || 'Blog post by Magnevents';
  const image = blogData.img || blogData.image_url || '/icon-512.png';
  const canonicalSlug = blogData.slug || normalizedId;

  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": title,
    "description": description,
    "image": image,
    "author": {
      "@type": "Organization",
      "name": "Magnevents"
    },
    "publisher": {
      "@type": "Organization",
      "name": "Magnevents",
      "logo": {
        "@type": "ImageObject",
        "url": "https://www.magnevents.in/logo.webp"
      }
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": `https://www.magnevents.in/blog-post/${canonicalSlug}`
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      {children}
    </>
  );
}
