// Browserless Edge Add-ons publisher (updates only — first submission of an
// item must go through the Partner Center dashboard).
//
// Auth: API key credentials from Partner Center -> Publish API page, stored in
// C:/Users/colet/.env as EDGE_CLIENT_ID / EDGE_API_KEY.
//
// Usage (from tools/edge-publish/):
//   node publish.mjs upload <item> <zip>     # upload new package to the draft
//   node publish.mjs publish <item> [notes]  # submit the draft for review
//   node publish.mjs items                   # list known items
//
// <item> is a key in items.json (e.g. security-headers).
// API reference: https://learn.microsoft.com/microsoft-edge/extensions/publish/api/using-addons-api

import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const API = "https://api.addons.microsoftedge.microsoft.com";
const ENV_PATH = "C:/Users/colet/.env";

function setting(name) {
  const line = readFileSync(ENV_PATH, "utf8")
    .split(/\r?\n/)
    .filter((l) => l.startsWith(name + "="))
    .pop();
  const v = line ? line.slice(name.length + 1).trim().replace(/^"|"$/g, "") : "";
  if (!v || v.startsWith("PASTE-OVER-THIS")) {
    console.error(`${name} missing from ${ENV_PATH}`);
    process.exit(1);
  }
  return v;
}

function headers(extra = {}) {
  return {
    Authorization: `ApiKey ${setting("EDGE_API_KEY")}`,
    "X-ClientID": setting("EDGE_CLIENT_ID"),
    ...extra,
  };
}

function productId(item) {
  const items = JSON.parse(readFileSync(resolve(HERE, "items.json"), "utf8"));
  const id = items[item];
  if (!id) {
    console.error(`Unknown item "${item}". Known: ${Object.keys(items).join(", ")}`);
    process.exit(1);
  }
  return id;
}

async function poll(url, label) {
  for (let i = 0; i < 60; i++) {
    const res = await fetch(url, { headers: headers() });
    const body = await res.json().catch(() => ({}));
    const status = body.status || res.status;
    if (status === "Succeeded") {
      console.log(`${label}: Succeeded`);
      return;
    }
    if (status === "Failed") {
      console.error(`${label}: FAILED`);
      console.error(JSON.stringify(body, null, 1));
      process.exit(1);
    }
    process.stdout.write(".");
    await new Promise((r) => setTimeout(r, 5000));
  }
  console.error(`${label}: timed out after 5 minutes`);
  process.exit(1);
}

const [cmd, item, arg] = process.argv.slice(2);

if (cmd === "items") {
  console.log(readFileSync(resolve(HERE, "items.json"), "utf8"));
} else if (cmd === "upload" && item && arg) {
  const id = productId(item);
  const zip = readFileSync(resolve(arg));
  const res = await fetch(`${API}/v1/products/${id}/submissions/draft/package`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/zip" }),
    body: zip,
  });
  if (res.status !== 202) {
    console.error(`Upload rejected: HTTP ${res.status}`);
    console.error(await res.text());
    process.exit(1);
  }
  const op = res.headers.get("location");
  console.log(`Uploaded (${zip.length} bytes), operation ${op}`);
  await poll(
    `${API}/v1/products/${id}/submissions/draft/package/operations/${op}`,
    "Package validation"
  );
  console.log(`Draft updated. Next: node publish.mjs publish ${item}`);
} else if (cmd === "publish" && item) {
  const id = productId(item);
  const res = await fetch(`${API}/v1/products/${id}/submissions`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/json" }),
    body: JSON.stringify({ notes: arg || "Routine update. All scanning is local; no data collected." }),
  });
  if (res.status !== 202) {
    console.error(`Publish rejected: HTTP ${res.status}`);
    console.error(await res.text());
    process.exit(1);
  }
  const op = res.headers.get("location");
  console.log(`Submitted for review, operation ${op}`);
  await poll(`${API}/v1/products/${id}/submissions/operations/${op}`, "Submission");
} else {
  console.log("Usage:");
  console.log("  node publish.mjs upload <item> <zip>");
  console.log("  node publish.mjs publish <item> [notes]");
  console.log("  node publish.mjs items");
}
