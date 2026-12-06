import axios from "axios";

// Emergent Managed Object Storage — used for worker/customer profile photos.
// Degrades gracefully (never a fake "uploaded") when EMERGENT_LLM_KEY isn't configured.
const STORAGE_BASE = (process.env.INTEGRATION_PROXY_URL || "").trim() || "https://integrations.emergentagent.com";
const STORAGE_URL = `${STORAGE_BASE.replace(/\/+$/, "")}/objstore/api/v1/storage`;
const APP_PREFIX = "sevasaathi";

let storageKey = null;

async function initStorage(force = false) {
  const emergentKey = process.env.EMERGENT_LLM_KEY;
  if (!emergentKey) return null;
  if (storageKey && !force) return storageKey;
  const resp = await axios.post(`${STORAGE_URL}/init`, { emergent_key: emergentKey }, { timeout: 30_000 });
  storageKey = resp.data.storage_key;
  return storageKey;
}

export function isStorageConfigured() {
  return Boolean(process.env.EMERGENT_LLM_KEY);
}

// Uploads one object. path should NOT include the app prefix — it's added here.
// Returns { path, size, etag } on success, or { skipped: true, reason } when not configured.
export async function putObject(relativePath, buffer, contentType) {
  const key = await initStorage();
  if (!key) return { skipped: true, reason: "Object storage is not configured (EMERGENT_LLM_KEY missing)" };
  const path = `${APP_PREFIX}/${relativePath}`;
  const resp = await axios.put(`${STORAGE_URL}/objects/${path}`, buffer, {
    headers: { "X-Storage-Key": key, "Content-Type": contentType },
    timeout: 120_000,
    maxBodyLength: Infinity,
  });
  return resp.data;
}

// Downloads one object. Throws on failure — callers decide how to answer the HTTP request.
export async function getObject(path) {
  const key = await initStorage();
  if (!key) throw new Error("Object storage is not configured");
  const resp = await axios.get(`${STORAGE_URL}/objects/${path}`, {
    headers: { "X-Storage-Key": key },
    responseType: "arraybuffer",
    timeout: 60_000,
  });
  return { data: Buffer.from(resp.data), contentType: resp.headers["content-type"] || "application/octet-stream" };
}
