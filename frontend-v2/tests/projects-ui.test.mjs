import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import { createServer } from "vite";

const dom = new JSDOM("<div id='root'></div>", { url: "http://localhost/ar/projects/" });
for (const name of ["window", "document", "navigator", "MutationObserver"]) Object.defineProperty(globalThis, name, { configurable: true, value: name === "window" ? dom.window : dom.window[name] });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; this.querySelector("button")?.focus(); };
dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new dom.window.Event("close")); };
const React = await import("react");
const { createRoot } = await import("react-dom/client");
const { renderToString } = await import("react-dom/server");
const { MemoryRouter, useLocation } = await import("react-router");
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, entries: [] }, appType: "custom", oxc: { jsx: { runtime: "automatic" } } });
const { default: Card } = await vite.ssrLoadModule("/app/components/ProjectCard.jsx");
const { default: Profile } = await vite.ssrLoadModule("/app/components/ProjectProfile.jsx");
const { default: Index } = await vite.ssrLoadModule("/app/components/ProjectsIndex.jsx");
const { default: Photos } = await vite.ssrLoadModule("/app/components/ProjectPhotos.jsx");
const { getProjects, getProject } = await vite.ssrLoadModule("/app/lib/projects.js");
const { projectsCopy } = await vite.ssrLoadModule("/app/lib/projects-copy.js");
const { projectsMeta, projectLinks, projectsJsonLd } = await vite.ssrLoadModule("/app/lib/projects-seo.js");
const detail = await vite.ssrLoadModule("/app/routes/project-detail.jsx");
after(async () => { await vite.close(); dom.window.close(); });
const element = (component, props) => React.createElement(component, props);
function render(component, props, entry = "/ar/projects/") {
  const host = document.createElement("div");
  host.innerHTML = renderToString(element(MemoryRouter, { initialEntries: [entry], children: element(component, props) }));
  return host;
}
function RouteProbe() { const location = useLocation(); return element("output", { id: "route-probe", children: location.pathname + location.search + "|" + JSON.stringify(location.state) }); }
async function mount(component, props, entry, check) {
  const root = createRoot(document.getElementById("root"));
  await React.act(async () => root.render(element(MemoryRouter, { initialEntries: [entry], children: [element(component, { ...props, key: "subject" }), element(RouteProbe, { key: "route" })] })));
  try { await check(); } finally { await React.act(async () => root.unmount()); }
}
async function click(target) { await React.act(async () => target.click()); }
for (const locale of ["ar", "en"]) {
  test(locale + ": real projects render one destination per card, visible location, native image dimensions", () => {
    for (const project of getProjects(locale)) {
      const card = render(Card, { locale, project });
      assert.equal(card.querySelectorAll("a").length, 1);
      assert.equal(card.querySelector("a").getAttribute("href"), "/" + locale + "/projects/" + project.slug + "/");
      assert.ok(card.querySelector("a").getAttribute("aria-label").includes(project.title));
      assert.equal(card.querySelector(".project-location").textContent, project.location);
      assert.equal(card.querySelectorAll("[hidden], button").length, 0);
      assert.equal(card.querySelector("img").getAttribute("width"), String(project.images.find((image) => image.cover).width));
    }
  });
  test(locale + ": detail preserves filtered back context and publishes no invented dates or review claims", () => {
    for (const project of getProjects(locale)) {
      const profile = render(Profile, { locale, project }, { pathname: "/" + locale + "/projects/" + project.slug + "/", state: { projectsSearch: "?q=Damascus&type=heat-pumps" } });
      assert.equal(profile.querySelector("h1").textContent, project.title);
      assert.equal(profile.querySelector(".project-back-link").getAttribute("href"), "/" + locale + "/projects/?q=Damascus&type=heat-pumps");
      assert.equal(profile.querySelectorAll("time").length, project.completedAt ? 1 : 0);
      assert.equal(profile.querySelectorAll(".project-photo").length, project.images.length);
      assert.equal(profile.querySelectorAll(".google-review-cta").length, 0);
      for (const language of ["ar", "en"]) assert.ok(projectLinks(locale, project.slug).some((link) => link.hrefLang === language && link.href.endsWith("/" + language + "/projects/" + project.slug + "/")));
      assert.equal(projectsMeta(locale, { project }).find((meta) => meta.name === "description").content, project.summary);
      assert.ok(!JSON.stringify(projectsJsonLd(locale, { project })).includes("aggregateRating"));
    }
  });
  test(locale + ": direct filtered URL hydrates, clearing restores all projects, details retain filter context", async () => {
    const projects = getProjects(locale);
    if (!projects.length) return;
    const copy = projectsCopy(locale);
    const q = projects[0].location;
    const url = "/" + locale + "/projects/?q=" + encodeURIComponent(q);
    // SSR always renders the same full list as the first client pass.
    assert.equal(render(Index, { locale, projects }, url).querySelectorAll(".project-card").length, projects.length);
    await mount(Index, { locale, projects }, url, async () => {
      assert.equal(document.querySelector('input[type="search"]').value, q);
      assert.ok(document.querySelectorAll(".project-card").length > 0);
      await click(document.querySelector(".project-details-link"));
      assert.ok(document.getElementById("route-probe").textContent.includes("projectsSearch"));
    });
    await mount(Index, { locale, projects }, "/" + locale + "/projects/?q=not-a-real-location-999", async () => {
      assert.equal(document.querySelectorAll(".project-card").length, 0);
      assert.equal(document.querySelector(".projects-empty h2").textContent, copy.empty);
      await click(document.querySelector(".projects-empty button"));
      assert.equal(document.querySelectorAll(".project-card").length, projects.length);
      assert.equal(document.querySelector('input[type="search"]').value, "");
    });
  });
}
test("unknown project is a 404 in server and client loaders, not a redirect or fake page", () => {
  for (const loader of [detail.loader, detail.clientLoader]) assert.throws(() => loader({ params: { locale: "en", projectSlug: "not-a-project-999" } }), (error) => error.status === 404);
  assert.equal(getProject("en", "not-a-project-999"), undefined);
  assert.equal(projectsMeta("en", { missing: true }).find((meta) => meta.name === "robots").content, "noindex, follow");
});
test("empty gallery has an honest state and no fake cards", () => {
  const host = render(Index, { locale: "ar", projects: [] });
  assert.equal(host.querySelectorAll(".project-card, input").length, 0);
  assert.equal(projectsMeta("ar", { projects: [] }).find((meta) => meta.name === "robots").content, "noindex, follow");
});
test("rapid filter and search changes preserve both URL parameters", async () => {
  const projects = getProjects("en");
  await mount(Index, { locale: "en", projects }, "/en/projects/", async () => {
    const select = document.querySelector("select"), input = document.querySelector('input[type="search"]');
    await React.act(async () => {
      select.value = "hot-water";
      select.dispatchEvent(new window.Event("change", { bubbles: true }));
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(input, "Damascus");
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    assert.equal(select.value, "hot-water");
    assert.equal(input.value, "Damascus");
    assert.equal(document.querySelectorAll(".project-card").length, 1);
    assert.ok(document.getElementById("route-probe").textContent.includes("type=hot-water"));
    assert.ok(document.getElementById("route-probe").textContent.includes("q=Damascus"));
  });
});
test("photo dialog opens, changes photo and closes with focus restored; no forced animation", async () => {
  const image = getProjects("en")[0]?.images[0];
  if (!image) return;
  const images = [image, { ...image, base: image.base + "-fixture", alt: "Test-only second photograph", cover: false }];
  await mount(Photos, { images, locale: "en" }, "/en/projects/", async () => {
    const opener = document.querySelector(".project-photo-zoom");
    await click(opener);
    assert.equal(document.querySelector("dialog").open, true);
    assert.equal(document.body.style.overflow, "hidden");
    await click([...document.querySelectorAll(".project-lightbox-controls button")].at(-1));
    assert.equal(document.querySelector(".project-lightbox img").alt, images[1].alt);
    await click(document.querySelector(".project-lightbox-close"));
    assert.equal(document.querySelector("dialog").open, false);
    assert.equal(document.activeElement, opener);
    assert.equal(document.body.style.overflow, "");
  });
});
