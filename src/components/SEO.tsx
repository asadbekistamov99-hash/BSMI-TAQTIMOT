import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';

export interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  ogType?: 'website' | 'article' | 'book' | 'profile';
  canonicalUrl?: string;
  noindex?: boolean;
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
}

const SITE_URL = "https://bsmianatomy.uz";
const DEFAULT_TITLE = "BSMI Anatomy — Odam anatomiyasi bo‘yicha ta’lim platformasi";
const DEFAULT_DESCRIPTION = "BSMI Anatomy — tibbiyot talabalari uchun odam anatomiyasi darslari, anatomiya testlari, 3D anatomik atlas va lotincha terminlar lug‘ati.";
const DEFAULT_KEYWORDS = "anatomiya, odam anatomiyasi, anatomiya testlari, anatomiya darslari, anatomiya onlayn, tibbiyot talabalari uchun anatomiya, BSMI Anatomy, anatomik atlas, odam organizmining tuzilishi";
const DEFAULT_OG_IMAGE = `${SITE_URL}/bsmi.jpg`;
const SITE_NAME = "BSMI Anatomy";

export function SEO({
  title,
  description = DEFAULT_DESCRIPTION,
  keywords = DEFAULT_KEYWORDS,
  ogImage = DEFAULT_OG_IMAGE,
  ogType = 'website',
  canonicalUrl,
  noindex = false,
  publishedTime,
  modifiedTime,
  author = "BSMI Odam Anatomiyasi Kafedrasi"
}: SEOProps) {
  const location = useLocation();
  const currentUrl = typeof window !== 'undefined' ? `${window.location.origin}${location.pathname}` : `${SITE_URL}${location.pathname}`;
  const finalCanonical = canonicalUrl || currentUrl;

  const fullTitle = title 
    ? (title.includes('BSMI') ? title : `${title} | BSMI Anatomy`)
    : DEFAULT_TITLE;

  const schemaOrgJSONLD = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        "name": SITE_NAME,
        "url": SITE_URL,
        "logo": { "@type": "ImageObject", "url": `${SITE_URL}/android-chrome-512x512.png` },
        "description": DEFAULT_DESCRIPTION
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        "url": SITE_URL,
        "name": SITE_NAME,
        "publisher": { "@id": `${SITE_URL}/#organization` },
        "inLanguage": ["uz", "ru", "en"]
      },
      {
        "@type": ogType === 'article' ? "Article" : "WebPage",
        "@id": `${finalCanonical}#webpage`,
        "name": fullTitle,
        "description": description,
        "url": finalCanonical,
        "image": { "@type": "ImageObject", "url": ogImage },
        "isPartOf": { "@id": `${SITE_URL}/#website` },
        "publisher": { "@id": `${SITE_URL}/#organization` },
        ...(ogType === 'article' && {
          "author": { "@type": "Organization", "name": author },
          ...(publishedTime && { "datePublished": publishedTime }),
          ...(modifiedTime && { "dateModified": modifiedTime })
        })
      }
    ]
  };

  return (
    <Helmet htmlAttributes={{ lang: 'uz' }}>
      {/* Standard Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={author} />
      <meta name="application-name" content={SITE_NAME} />
      <link rel="canonical" href={finalCanonical} />

      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
      )}

      {/* Open Graph / Facebook / Telegram / WhatsApp */}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={finalCanonical} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:alt" content={fullTitle} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:locale" content="uz_UZ" />
      <meta property="og:locale:alternate" content="ru_RU" />
      <meta property="og:locale:alternate" content="en_US" />

      {/* Twitter Meta Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* Article specific metadata */}
      {publishedTime && <meta property="article:published_time" content={publishedTime} />}
      {modifiedTime && <meta property="article:modified_time" content={modifiedTime} />}
      {author && <meta property="article:author" content={author} />}

      {/* Structured Data (JSON-LD) */}
      <script type="application/ld+json">
        {JSON.stringify(schemaOrgJSONLD)}
      </script>
    </Helmet>
  );
}

export default SEO;
