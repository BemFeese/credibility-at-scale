#!/usr/bin/env node
"use strict";

/**
 * Production smoke test for Credibility at Scale.
 *
 * Read-only: it never writes to the database and never follows a purchase link.
 *
 * Usage:
 *   SMOKE_BASE_URL=https://credibilityatscale.com node deploy/smoke-test.js
 *   SMOKE_BASE_URL=http://127.0.0.1:3100 node deploy/smoke-test.js
 *
 * Optional:
 *   SMOKE_EXPECT_INDEXABLE=true   assert the launch noindex has been removed
 *   SMOKE_HTTP_URL=http://...     assert HTTP redirects to the canonical https host
 *   SMOKE_WWW_URL=https://www...  assert www redirects to the apex host
 *   SMOKE_OUTPUT=path.json        write the result document (default below)
 *   SMOKE_TIMEOUT_MS=15000        per-request timeout
 *
 * Exit code 0 only when every check passes.
 */

const fs = require("fs");
const path = require("path");

const baseUrl = (
  process.env.SMOKE_BASE_URL ||
  process.env.SITE_URL ||
  "http://127.0.0.1:3100"
).replace(/\/+$/, "");
const parsed = new URL(baseUrl);
const isHttps = parsed.protocol === "https:";
const isLocal = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(
  parsed.hostname,
);
const expectIndexable = process.env.SMOKE_EXPECT_INDEXABLE === "true";
const timeoutMs = Number.parseInt(process.env.SMOKE_TIMEOUT_MS || "15000", 10);
const outputPath =
  process.env.SMOKE_OUTPUT ||
  path.join(
    path.resolve(__dirname, ".."),
    "docs",
    "evidence",
    "stage9",
    "smoke-test.json",
  );

if (!isHttps && !isLocal && process.env.SMOKE_ALLOW_HTTP !== "true") {
  console.error(
    `Refusing to smoke test ${baseUrl}: production checks require https. ` +
      "Set SMOKE_ALLOW_HTTP=true only for a deliberate plaintext test.",
  );
  process.exit(2);
}

const results = [];
const failures = [];

function check(name, pass, detail) {
  results.push({ name, pass: Boolean(pass), detail: String(detail ?? "") });
  const mark = pass ? "PASS" : "FAIL";
  console.log(`${mark}  ${name}${detail ? ` - ${detail}` : ""}`);
  if (!pass) failures.push(`${name}: ${detail}`);
}

async function request(target, options = {}) {
  const url = target.startsWith("http") ? target : `${baseUrl}${target}`;
  const response = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "user-agent": "credibility-at-scale-smoke/1.0" },
    ...options,
  });
  const text = await response.text();
  return { response, text, url };
}

function header(response, name) {
  return (response.headers.get(name) || "").toLowerCase();
}

function h1Count(html) {
  return (html.match(/<h1[\s>]/gi) || []).length;
}

async function checkRoute(route, expectedText) {
  try {
    const { response, text } = await request(route);
    check(
      `route ${route}`,
      response.status === 200,
      `status ${response.status}`,
    );
    if (expectedText) {
      check(
        `content ${route}`,
        text.includes(expectedText),
        `contains "${expectedText}"`,
      );
    }
    check(`single h1 ${route}`, h1Count(text) === 1, `${h1Count(text)} h1`);
  } catch (error) {
    check(`route ${route}`, false, error instanceof Error ? error.message : String(error));
  }
}

async function main() {
  console.log(`Smoke testing ${baseUrl}\n`);

  // -- health -------------------------------------------------------------
  try {
    const { response, text } = await request("/api/health");
    check("health status", response.status === 200, `status ${response.status}`);
    check(
      "health cache-control",
      header(response, "cache-control").includes("no-store"),
      response.headers.get("cache-control") || "missing",
    );
    let body = null;
    try {
      body = JSON.parse(text);
    } catch {
      // reported below
    }
    check("health json", body !== null, "parseable JSON");
    if (body) {
      check("health status field", body.status === "ok", String(body.status));
      check("health db field", body.db === "ok", String(body.db));
      check(
        "health version",
        typeof body.version === "string" && body.version.length > 0,
        String(body.version),
      );
      check(
        "health has no filesystem path",
        !text.includes("storage") && !text.includes("/app/"),
        "no path leaked",
      );
    }
  } catch (error) {
    check("health status", false, error instanceof Error ? error.message : String(error));
  }

  // -- public routes ------------------------------------------------------
  await checkRoute("/", "Credibility at Scale");
  await checkRoute("/book", "Credibility at Scale");
  await checkRoute("/author", "Barth T. Feese");
  await checkRoute("/insights", "Insights");
  await checkRoute("/buy-contact", "Buy the Book");
  await checkRoute("/privacy", "Privacy notice");
  await checkRoute("/admin/login", "Administration sign in");
  await checkRoute("/newsletter/status", "Newsletter status");

  // -- indexability -------------------------------------------------------
  try {
    const { response, text } = await request("/");
    const metaNoindex = /<meta[^>]+name="robots"[^>]+noindex/i.test(text);
    const headerNoindex = header(response, "x-robots-tag").includes("noindex");
    if (expectIndexable) {
      check("launch: no meta noindex", !metaNoindex, "absent");
      check("launch: no x-robots-tag noindex", !headerNoindex, "absent");
    } else {
      check("pre-launch: meta noindex", metaNoindex, "present");
      check("pre-launch: x-robots-tag noindex", headerNoindex, "present");
    }
  } catch (error) {
    check("indexability", false, error instanceof Error ? error.message : String(error));
  }

  // -- robots and sitemap -------------------------------------------------
  try {
    const { response, text } = await request("/robots.txt");
    check("robots status", response.status === 200, `status ${response.status}`);
    check(
      "robots sitemap",
      text.includes(`Sitemap: ${baseUrl}/sitemap.xml`),
      "canonical sitemap URL",
    );
    if (expectIndexable) {
      check("robots allows public pages", text.includes("Allow: /"), "Allow: /");
      check("robots blocks admin", text.includes("Disallow: /admin"), "Disallow: /admin");
    } else {
      check("robots pre-launch disallow", text.includes("Disallow: /"), "Disallow: /");
    }
  } catch (error) {
    check("robots status", false, error instanceof Error ? error.message : String(error));
  }

  try {
    const { response, text } = await request("/sitemap.xml");
    check("sitemap status", response.status === 200, `status ${response.status}`);
    check("sitemap xml", text.includes("<urlset"), "urlset element");
    check("sitemap canonical", text.includes(`${baseUrl}/book`), "/book entry");
  } catch (error) {
    check("sitemap status", false, error instanceof Error ? error.message : String(error));
  }

  // -- security.txt -------------------------------------------------------
  try {
    const { response, text } = await request("/.well-known/security.txt");
    check("security.txt status", response.status === 200, `status ${response.status}`);
    check("security.txt contact", text.includes("Contact: mailto:"), "mailto contact");
  } catch (error) {
    check("security.txt status", false, error instanceof Error ? error.message : String(error));
  }

  // -- security headers ---------------------------------------------------
  try {
    const { response } = await request("/");
    const expected = {
      "x-content-type-options": "nosniff",
      "x-frame-options": "deny",
      "referrer-policy": "strict-origin-when-cross-origin",
      "cross-origin-opener-policy": "same-origin",
      "cross-origin-resource-policy": "same-origin",
      "x-permitted-cross-domain-policies": "none",
      "origin-agent-cluster": "?1",
      "x-dns-prefetch-control": "off",
    };
    for (const [name, value] of Object.entries(expected)) {
      check(`header ${name}`, header(response, name) === value, response.headers.get(name) || "missing");
    }
    check(
      "header permissions-policy",
      header(response, "permissions-policy").includes("camera=()"),
      response.headers.get("permissions-policy") || "missing",
    );
    check(
      "header strict-transport-security",
      header(response, "strict-transport-security").includes("max-age="),
      response.headers.get("strict-transport-security") || "missing",
    );
    check("header no x-powered-by", !response.headers.has("x-powered-by"), "absent");
    check("header x-request-id", Boolean(response.headers.get("x-request-id")), "present");
  } catch (error) {
    check("security headers", false, error instanceof Error ? error.message : String(error));
  }

  // -- admin gate and not-found paths ------------------------------------
  try {
    const { response } = await request("/admin");
    const location = response.headers.get("location") || "";
    check(
      "admin gate redirect",
      [301, 302, 303, 307, 308].includes(response.status),
      `status ${response.status}`,
    );
    check("admin gate destination", location.includes("/admin/login"), location || "missing");
  } catch (error) {
    check("admin gate redirect", false, error instanceof Error ? error.message : String(error));
  }

  for (const route of [
    "/this-route-does-not-exist-smoke",
    "/go/999999",
    "/api/media/999999",
    "/downloads/999999",
  ]) {
    try {
      const { response } = await request(route);
      check(`404 ${route}`, response.status === 404, `status ${response.status}`);
    } catch (error) {
      check(`404 ${route}`, false, error instanceof Error ? error.message : String(error));
    }
  }

  // -- optional redirect checks ------------------------------------------
  if (process.env.SMOKE_HTTP_URL) {
    try {
      const { response } = await request(`${process.env.SMOKE_HTTP_URL.replace(/\/+$/, "")}/`);
      const location = response.headers.get("location") || "";
      check(
        "http to https redirect",
        [301, 302, 307, 308].includes(response.status) && location.startsWith("https://"),
        `status ${response.status} location ${location || "missing"}`,
      );
    } catch (error) {
      check("http to https redirect", false, error instanceof Error ? error.message : String(error));
    }
  }

  if (process.env.SMOKE_WWW_URL) {
    try {
      const { response } = await request(
        `${process.env.SMOKE_WWW_URL.replace(/\/+$/, "")}/book`,
      );
      const location = response.headers.get("location") || "";
      check(
        "www to apex redirect",
        [301, 302, 307, 308].includes(response.status) &&
          location.startsWith(`${baseUrl}/book`),
        `status ${response.status} location ${location || "missing"}`,
      );
    } catch (error) {
      check("www to apex redirect", false, error instanceof Error ? error.message : String(error));
    }
  }

  // -- summary ------------------------------------------------------------
  const passed = results.filter((result) => result.pass).length;
  const failed = results.length - passed;
  const document = {
    generatedAt: new Date().toISOString(),
    baseUrl,
    expectIndexable,
    total: results.length,
    passed,
    failed,
    results,
  };

  try {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, `${JSON.stringify(document, null, 2)}\n`, "utf8");
    console.log(`\nResult written to ${outputPath}`);
  } catch (error) {
    console.warn(
      `Could not write ${outputPath}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  console.log(`\n${passed}/${results.length} checks passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
