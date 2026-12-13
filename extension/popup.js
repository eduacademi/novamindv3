const $ = (id) => document.getElementById(id);

function setStatus(el, text, kind) {
  el.textContent = text;
  el.className = `status ${kind || ""}`;
}

function show(view) {
  $("save-view").hidden = view !== "save";
  $("settings-view").hidden = view !== "settings";
  $("toggle-settings").textContent = view === "settings" ? "Geri" : "Ayarlar";
}

document.addEventListener("DOMContentLoaded", async () => {
  let settings = await nmGetSettings();
  let tab = null;
  let meta = null;

  $("server-url").value = settings.serverUrl;
  $("token").value = settings.token;

  const wantsSettings = location.hash === "#settings" || !nmIsConfigured(settings);
  show(wantsSettings ? "settings" : "save");

  $("toggle-settings").addEventListener("click", () => {
    show($("settings-view").hidden ? "settings" : "save");
  });

  $("settings-save").addEventListener("click", async () => {
    const next = { serverUrl: $("server-url").value, token: $("token").value };
    if (!/^https?:\/\//i.test(next.serverUrl.trim())) {
      return setStatus($("settings-status"), "Geçerli bir adres girin (https://…).", "err");
    }
    if (!next.token.trim().startsWith("nmx_")) {
      return setStatus($("settings-status"), "Anahtar nmx_ ile başlamalı.", "err");
    }
    await nmSaveSettings(next);
    settings = await nmGetSettings();
    setStatus($("settings-status"), "Kaydedildi.", "ok");
    setTimeout(() => show("save"), 600);
  });

  try {
    const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
    tab = active || null;
  } catch { /* no tab */ }

  if (!tab || !/^https?:/i.test(tab.url || "")) {
    $("page-url").textContent = "Bu sayfa kaydedilemez.";
    $("save-btn").disabled = true;
    return;
  }

  $("page-url").textContent = tab.url;
  $("page-title").value = tab.title || "";

  if (nmIsConfigured(settings)) {
    nmRequest("/api/metadata", { url: tab.url }, settings)
      .then((data) => {
        meta = data;
        if (data && data.title && !$("page-title").dataset.touched) $("page-title").value = data.title;
      })
      .catch(() => {});
  }
  $("page-title").addEventListener("input", (e) => { e.target.dataset.touched = "1"; });

  $("save-btn").addEventListener("click", async () => {
    const btn = $("save-btn");
    btn.disabled = true;
    btn.textContent = "Kaydediliyor…";
    setStatus($("save-status"), "");
    try {
      await nmRequest("/api/extension/save", {
        url: tab.url,
        title: $("page-title").value.trim() || tab.title || tab.url,
        description: meta?.description || "",
        thumbnail_url: meta?.thumbnail_url || "",
        author: meta?.author || "",
        platform: meta?.platform || "other",
        note: $("page-note").value.trim(),
      }, settings);
      setStatus($("save-status"), "Kaydedildi. NovaMind açıkken kütüphanene eklenecek.", "ok");
      setTimeout(() => window.close(), 1400);
    } catch (err) {
      btn.disabled = false;
      btn.textContent = "Kütüphaneye kaydet";
      if (err.message === "NOT_CONFIGURED") return show("settings");
      const msg = err.status === 401
        ? "Bağlantı anahtarı geçersiz. Ayarlardan yenileyin."
        : err.status ? err.message : "Sunucuya ulaşılamadı. Adresi kontrol edin.";
      setStatus($("save-status"), msg, "err");
    }
  });
});
