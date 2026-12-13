importScripts("shared.js");

chrome.runtime.onInstalled.addListener((details) => {
  chrome.contextMenus.create({
    id: "save-to-novamind",
    title: "NovaMind'a kaydet",
    contexts: ["page", "link"],
  });
  if (details.reason === "install") chrome.runtime.openOptionsPage();
});

function notify(title, message) {
  chrome.notifications.create({ type: "basic", iconUrl: "icons/icon-128.png", title, message });
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "save-to-novamind") return;
  const url = info.linkUrl || info.pageUrl || (tab && tab.url);
  if (!url || !/^https?:/i.test(url)) return notify("NovaMind", "Bu sayfa kaydedilemez.");

  try {
    await nmRequest("/api/extension/save", {
      url,
      title: info.linkUrl ? info.selectionText || url : (tab && tab.title) || url,
      note: "",
      platform: "other",
    });
    notify("NovaMind", "Kütüphanene eklendi.");
  } catch (err) {
    if (err.message === "NOT_CONFIGURED") {
      chrome.runtime.openOptionsPage();
      return;
    }
    notify("Kaydedilemedi", err.status === 401 ? "Bağlantı anahtarı geçersiz. Ayarlardan yenileyin." : err.message);
  }
});
