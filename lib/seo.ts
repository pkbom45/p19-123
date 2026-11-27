/**
 * ค่าคงที่ SEO ของเว็บไซต์ + ตัวสร้าง Structured Data (Schema.org / JSON-LD)
 * ใช้ร่วมกันระหว่าง layout, หน้า landing, robots.txt และ sitemap.xml
 */

export const SITE = {
  name: "123 Pickleball Court",
  shortName: "123 Pickleball",
  description:
    "123 Pickleball Court สนามพิคเคิลบอลในร่ม 4 คอร์ต ที่ P19 Avenue พุทธบูชา–พระราม 2 กรุงเทพฯ จองสนามออนไลน์ ราคาเริ่ม 320 บาท/ชม.",
  /** URL หลักของเว็บ — ตั้ง NEXT_PUBLIC_SITE_URL บน production (ไม่ต้องมี / ปิดท้าย) */
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, ""),
  locale: "th_TH",
  language: "th-TH",
  mapsUrl: "https://maps.app.goo.gl/zS8LwqGpwonEM93c9",
  /** OG image ต้องเป็น JPEG/PNG ขนาด 1200×630 (WebP บางแพลตฟอร์มไม่แสดง) */
  ogImage: "/images/og-cover.jpg",
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: "สนามพิคเคิลบอลในร่ม 123 Pickleball Court",
  priceRange: "฿320–฿450",
  /** เบอร์ร้าน (ไม่ใส่ = ไม่ประกาศใน schema) — ตั้ง NEXT_PUBLIC_SITE_PHONE */
  telephone: (process.env.NEXT_PUBLIC_SITE_PHONE || "").trim(),
  /** เวลาเปิด-ปิดจริง (ตรงกับตาราง time_slots: 08:00–21:00) */
  openingHours: { opens: "08:00", closes: "21:00" },
  /** พิกัด (ถ้าตั้ง NEXT_PUBLIC_SITE_LAT / NEXT_PUBLIC_SITE_LNG) */
  geo: {
    latitude: Number(process.env.NEXT_PUBLIC_SITE_LAT || ""),
    longitude: Number(process.env.NEXT_PUBLIC_SITE_LNG || ""),
  },
  address: {
    streetAddress: "P19 Avenue · พุทธบูชา–พระราม 2",
    addressLocality: "เขตราษฎร์บูรณะ",
    addressRegion: "กรุงเทพมหานคร",
    postalCode: "10140",
    addressCountry: "TH",
  },
} as const;

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
const hasGeo = Number.isFinite(SITE.geo.latitude) && Number.isFinite(SITE.geo.longitude) && SITE.geo.latitude !== 0;

/** URL เต็มจาก path ภายในเว็บ */
export function absoluteUrl(path = "/"): string {
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}

/** สถานประกอบการ/สนาม (LocalBusiness + SportsActivityLocation) */
export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": ["SportsActivityLocation", "LocalBusiness"],
    "@id": `${SITE.url}/#organization`,
    name: SITE.name,
    alternateName: SITE.shortName,
    description: SITE.description,
    url: SITE.url,
    image: absoluteUrl(SITE.ogImage),
    logo: absoluteUrl("/favicon.svg"),
    priceRange: SITE.priceRange,
    address: { "@type": "PostalAddress", ...SITE.address },
    areaServed: { "@type": "City", name: "กรุงเทพมหานคร" },
    hasMap: SITE.mapsUrl,
    sameAs: [SITE.mapsUrl],
    sport: "Pickleball",
    // ประกาศเมื่อมีข้อมูลจริงเท่านั้น (ไม่แต่งข้อมูล)
    ...(SITE.telephone ? { telephone: SITE.telephone } : {}),
    ...(hasGeo ? { geo: { "@type": "GeoCoordinates", latitude: SITE.geo.latitude, longitude: SITE.geo.longitude } } : {}),
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: DAYS_OF_WEEK,
        opens: SITE.openingHours.opens,
        closes: SITE.openingHours.closes,
      },
    ],
  };
}

/** เว็บไซต์ (WebSite) — ใช้ผูกชื่อเว็บกับ URL หลัก */
export function websiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE.url}/#website`,
    name: SITE.name,
    url: SITE.url,
    inLanguage: SITE.language,
    description: SITE.description,
    publisher: { "@id": `${SITE.url}/#organization` },
  };
}

/** BreadcrumbList — ส่งเส้นทางหน้าให้ Google แสดงในผลค้นหา */
export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
