import { cache } from 'react';
import { supabasePublic } from '@/app/utils/supabasePublic';
import { defaultBlogs } from '../data';
import { redirect } from 'next/navigation';

export const revalidate = 604800; // Cache blog pages at Edge CDN for 7 days (slashes ISR writes)

export function generateStaticParams() {
  return [];
}

const getCachedBlog = cache(async (normalizedId) => {
  const staticBlog = defaultBlogs.find(b => b.slug === normalizedId || b.id === normalizedId);
  if (staticBlog) return staticBlog;

  try {
    const { data } = await supabasePublic.from('blogs').select('*').eq('slug', normalizedId).single();
    if (data) return data;

    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(normalizedId)) {
      const { data: dataById } = await supabasePublic.from('blogs').select('*').eq('id', normalizedId).single();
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
    redirect('/artists');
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
