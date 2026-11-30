import { MetadataRoute } from "next";
import { getChildPages, getPageModifiedDates } from "@/app/_services/api";

type Locale = "es" | "en";

const BASE_URL = "https://klarq.eu";
const LANGUAGES: Locale[] = ["es", "en"];

// Hreflang alternates for a path, in the same shape the pages themselves
// declare (es, en, x-default -> en), so the sitemap and the <link> tags never
// disagree.
function alternatesFor(path: string) {
  return {
    languages: {
      es: `${BASE_URL}/es${path}`,
      en: `${BASE_URL}/en${path}`,
      "x-default": `${BASE_URL}/en${path}`,
    },
  };
}

function latest(dates: (Date | undefined)[]): Date | undefined {
  const valid = dates.filter((d): d is Date => !!d);
  if (!valid.length) return undefined;
  return new Date(Math.max(...valid.map((d) => d.getTime())));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    { route: "/architecture", slug: "architecture", priority: 0.7 },
    { route: "/contact", slug: "contact", priority: 0.7 },
    { route: "/decor", slug: "decor", priority: 0.7 },
    { route: "/development", slug: "development", priority: 0.7 },
    { route: "/publications", slug: "publications", priority: 0.7 },
  ];

  // Real "last modified" per page, from WordPress. A date that is always
  // "today" tells crawlers nothing and teaches them to ignore the field.
  const modifiedDates = await getPageModifiedDates();

  const projects: Record<
    Locale,
    { section: string; slug: string; modified?: Date }[]
  > = { es: [], en: [] };

  for (const lang of LANGUAGES) {
    const parentSlug = lang === "es" ? "spanish-pages" : "english-pages";
    for (const section of ["architecture", "development"]) {
      try {
        const pages = await getChildPages(section, lang, parentSlug);
        for (const project of pages) {
          projects[lang].push({
            section,
            slug: project.slug,
            modified: modifiedDates.get(`${lang}/${section}/${project.slug}`),
          });
        }
      } catch (error) {
        console.error(error);
      }
    }
  }

  const siteModified = latest(Array.from(modifiedDates.values()));

  const homeRoutes = LANGUAGES.map((lang) => ({
    url: `${BASE_URL}/${lang}`,
    lastModified: modifiedDates.get(`${lang}/home`),
    priority: 1.0,
    alternates: alternatesFor(""),
  }));

  const allStaticRoutes = LANGUAGES.flatMap((lang) =>
    staticRoutes.map(({ route, slug, priority }) => ({
      url: `${BASE_URL}/${lang}${route}`,
      // Publications is fed from code (press list), not WordPress, so its WP
      // page date is stale; it follows the latest change anywhere on the site.
      lastModified:
        slug === "publications"
          ? siteModified
          : modifiedDates.get(`${lang}/${slug}`),
      priority,
      alternates: alternatesFor(route),
    }))
  );

  const allProjectRoutes = LANGUAGES.flatMap((lang) => {
    const other: Locale = lang === "es" ? "en" : "es";
    return projects[lang].map((project) => {
      const path = `/${project.section}/${project.slug}`;
      const hasTranslation = projects[other].some(
        (p) => p.section === project.section && p.slug === project.slug
      );
      return {
        url: `${BASE_URL}/${lang}${path}`,
        lastModified: project.modified,
        priority: 0.6,
        ...(hasTranslation ? { alternates: alternatesFor(path) } : {}),
      };
    });
  });

  return [...allStaticRoutes, ...homeRoutes, ...allProjectRoutes];
}
