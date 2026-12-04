import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SITE } from '@/lib/seo';
import { JsonLd } from '@/components/seo/json-ld';
import { organizationSchema, websiteSchema } from '@/lib/seo';

/** SEO / metatag / Open Graph / Twitter Card (ค่าใช้ร่วมทุกหน้า — หน้าไหนต้องการเพิ่มให้ export metadata ของตัวเอง) */
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} | P19 Avenue`, template: `%s | ${SITE.name}` },
  description: SITE.description,
  keywords: ['pickleball', 'พิคเคิลบอล', 'สนามพิคเคิลบอล', 'จองสนาม', 'P19 Avenue', '123 Pickleball Court', 'สนามในร่ม กรุงเทพ'],
  applicationName: SITE.name,
  authors: [{ name: SITE.name, url: SITE.url }],
  creator: SITE.name,
  publisher: SITE.name,
  category: 'sports',
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    locale: SITE.locale,
    title: `${SITE.name} | P19 Avenue`,
    description: SITE.description,
    images: [{ url: SITE.ogImage, width: SITE.ogImageWidth, height: SITE.ogImageHeight, alt: SITE.ogImageAlt }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE.name} | P19 Avenue`,
    description: SITE.description,
    images: [SITE.ogImage],
  },
  icons: { icon: '/favicon.svg', shortcut: '/favicon.svg', apple: '/favicon.svg' },
  formatDetection: { telephone: false, address: false },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#15334d' };

export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="th"><head><link rel="preconnect" href="https://fonts.googleapis.com"/><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous"/><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@100..900&display=swap" rel="stylesheet"/></head><body><JsonLd id="ld-organization" data={organizationSchema()}/><JsonLd id="ld-website-global" data={websiteSchema()}/>{children}</body></html>; }
