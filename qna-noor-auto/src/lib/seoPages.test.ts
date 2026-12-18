import assert from "node:assert/strict";
import test from "node:test";
import { findSeoPage, ROBOTS_DISALLOW, SEO_PAGES } from "./seoPages";
import { isPublicPath } from "./auth";

test("SEO page slugs are unique and URL-safe", () => {
  const slugs = SEO_PAGES.map((page) => page.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const slug of slugs) assert.match(slug, /^[a-z0-9-]+$/);
});

test("SEO titles and descriptions fit search result limits", () => {
  for (const page of SEO_PAGES) {
    assert.ok(page.title.length <= 65, `${page.slug} title is ${page.title.length} chars`);
    assert.ok(page.description.length <= 160, `${page.slug} description is ${page.description.length} chars`);
    assert.ok(page.faqs.length > 0 && page.features.length > 0);
  }
});

test("findSeoPage returns null for unknown slugs", () => {
  assert.equal(findSeoPage("nope"), null);
  assert.equal(findSeoPage(SEO_PAGES[0].slug), SEO_PAGES[0]);
});

test("SEO pages and crawler files are public, private links are disallowed", () => {
  for (const page of SEO_PAGES) assert.equal(isPublicPath(`/for/${page.slug}`), true);
  assert.equal(isPublicPath("/robots.txt"), true);
  assert.equal(isPublicPath("/sitemap.xml"), true);
  assert.ok(ROBOTS_DISALLOW.includes("/p/"));
  assert.ok(ROBOTS_DISALLOW.includes("/admin"));
});

test("comparison pages carry a trademark disclaimer", () => {
  const comparisons = SEO_PAGES.filter((page) => page.slug.endsWith("-alternative"));
  assert.ok(comparisons.length > 0);
  for (const page of comparisons) {
    assert.match(page.disclaimer ?? "", /not affiliated/);
  }
});
