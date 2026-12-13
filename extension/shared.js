// Shared helpers for the popup and the background worker.
const NM_DEFAULTS = { serverUrl: "", token: "" };

function nmNormalizeUrl(url) {
  return String(url || "").trim().replace(/\/+$/, "");
}

async function nmGetSettings() {
  const stored = await chrome.storage.sync.get(NM_DEFAULTS);
  return { serverUrl: nmNormalizeUrl(stored.serverUrl), token: String(stored.token || "").trim() };
}

async function nmSaveSettings(settings) {
  await chrome.storage.sync.set({
    serverUrl: nmNormalizeUrl(settings.serverUrl),
    token: String(settings.token || "").trim(),
  });
}

function nmIsConfigured(s) {
  return Boolean(s.serverUrl && s.token);
}

async function nmRequest(path, body, settings) {
  const s = settings || (await nmGetSettings());
  if (!nmIsConfigured(s)) throw new Error("NOT_CONFIGURED");
  const res = await fetch(`${s.serverUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-extension-token": s.token },
    body: JSON.stringify(body),
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}
