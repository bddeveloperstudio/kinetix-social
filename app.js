const USER_PREF_KEY = "kinetix_my_prefs_v1";
const LOCAL_CHATS_KEY = "kinetix_local_chats_v1";
const OPS_CONFIG_KEY = "kinetix_platform_config_v1";

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getPlatformConfig() {
  return {
    companyName: "BD developer studio.com",
    locationEnabled: false,
    customLinks: [],
    ...readStore(OPS_CONFIG_KEY, {})
  };
}

function getUserPrefs() {
  return {
    name: "Zakir",
    bio: "",
    theme: "dark",
    lang: "bn",
    locationLabel: "",
    ...readStore(USER_PREF_KEY, {})
  };
}

function applyUserTheme(theme) {
  const mode = theme === "light" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", mode);
  const sel = document.getElementById("myThemeSelect");
  if (sel) sel.value = mode;
}

function previewUserTheme(theme) {
  applyUserTheme(theme);
}

function cycleUserTheme() {
  const prefs = getUserPrefs();
  prefs.theme = prefs.theme === "dark" ? "light" : "dark";
  writeStore(USER_PREF_KEY, prefs);
  applyUserTheme(prefs.theme);
  showSocialToast(prefs.theme === "light" ? "Light Mode চালু হয়েছে" : "Dark Mode চালু হয়েছে");
}

function toggleUserSideMenu(open) {
  const drawer = document.getElementById("userSideMenu");
  const backdrop = document.getElementById("drawerBackdrop");
  if (drawer) drawer.classList.toggle("hidden", !open);
  if (backdrop) backdrop.classList.toggle("hidden", !open);
}

function attachMyLocation() {
  const cfg = getPlatformConfig();
  if (!cfg.locationEnabled) {
    showSocialToast("লোকেশন অপশন বর্তমানে বন্ধ আছে।");
    return;
  }
  if (!navigator.geolocation) {
    showSocialToast("এই ব্রাউজারে লোকেশন সাপোর্ট নেই।");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude.toFixed(3);
      const lon = pos.coords.longitude.toFixed(3);
      const prefs = getUserPrefs();
      prefs.locationLabel = `${lat}, ${lon}`;
      writeStore(USER_PREF_KEY, prefs);
      const badge = document.getElementById("locationBadgeText");
      if (badge) badge.textContent = `যুক্ত হয়েছে: ${prefs.locationLabel}`;
      showSocialToast("লোকেশন যুক্ত হয়েছে।");
    },
    () => {
      showSocialToast("লোকেশন পারমিশন দেওয়া হয়নি।");
    }
  );
}

function saveMyUserPreferences() {
  const current = getUserPrefs();
  const name = String(document.getElementById("myProfileNameInput")?.value ?? "").trim() || current.name;
  const bio = String(document.getElementById("myBioInput")?.value ?? "").trim();
  const theme = document.getElementById("myThemeSelect")?.value === "light" ? "light" : "dark";
  const lang = document.getElementById("myLangSelect")?.value || "bn";

  const updated = {
    ...current,
    name,
    bio,
    theme,
    lang,
    updatedAt: Date.now()
  };
  writeStore(USER_PREF_KEY, updated);
  applyUserTheme(theme);
  syncUserHeader();

  if (window.KinetixCloud?.saveOwnProfile) {
    window.KinetixCloud.saveOwnProfile(updated).catch(() => {});
  }

  toggleUserSideMenu(false);
  showSocialToast("আপনার প্রোফাইল ও থিম সেটিংস সেভ হয়েছে।");
}

function syncPlatformConfigToUI() {
  const cfg = getPlatformConfig();
  const topBrand = document.getElementById("topbarCompanyLabel");
  const drawerBrand = document.getElementById("drawerCompanyLabel");
  if (topBrand) topBrand.textContent = cfg.companyName || "BD developer studio.com";
  if (drawerBrand) drawerBrand.textContent = cfg.companyName || "BD developer studio.com";

  const locBox = document.getElementById("userLocationBox");
  const locBadge = document.getElementById("locationBadgeText");
  const prefs = getUserPrefs();
  if (locBox) {
    locBox.classList.toggle("hidden", !cfg.locationEnabled);
  }
  if (locBadge) {
    locBadge.textContent = prefs.locationLabel ? `যুক্ত হয়েছে: ${prefs.locationLabel}` : "লোকেশন যুক্ত নেই";
  }

  const linksContainer = document.getElementById("userCustomLinksBox");
  if (linksContainer) {
    const baseHtml = `
      <a href="#feedSection" onclick="toggleUserSideMenu(false)">🏠 হোম ও ফিড</a>
      <a href="#chatSection" onclick="toggleUserSideMenu(false)">💬 চ্যাটস (৪৮h সার্ভার মেমোরি)</a>
    `;
    const extraHtml = (cfg.customLinks || [])
      .filter((item) => /^https?:\/\//i.test(item.url || ""))
      .map((item) => {
        const safeLabel = String(item.label || "Link").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        const safeUrl = String(item.url).replace(/"/g, "&quot;");
        return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">🔗 ${safeLabel}</a>`;
      })
      .join("");
    linksContainer.innerHTML = baseHtml + extraHtml;
  }
}

function syncUserHeader() {
  const prefs = getUserPrefs();
  const nameInput = document.getElementById("myProfileNameInput");
  const bioInput = document.getElementById("myBioInput");
  const langSelect = document.getElementById("myLangSelect");
  const avatar = document.getElementById("composerAvatar");

  if (nameInput) nameInput.value = prefs.name;
  if (bioInput) bioInput.value = prefs.bio;
  if (langSelect) langSelect.value = prefs.lang;
  if (avatar) avatar.textContent = (prefs.name || "K").charAt(0).toUpperCase();
}

function sendQuickChat() {
  const input = document.getElementById("chatMessageInput");
  const msg = String(input?.value ?? "").trim();
  if (!msg) return;

  const prefs = getUserPrefs();
  const chats = readStore(LOCAL_CHATS_KEY, []);
  chats.push({
    sender: prefs.name || "Me",
    text: msg,
    at: Date.now()
  });
  writeStore(LOCAL_CHATS_KEY, chats.slice(-60));
  if (input) input.value = "";
  renderLocalChats();
}

function renderLocalChats() {
  const box = document.getElementById("chatMessagesBox");
  if (!box) return;
  const chats = readStore(LOCAL_CHATS_KEY, []);
  box.innerHTML = "";
  chats.forEach((c) => {
    const item = document.createElement("div");
    item.className = "chat-msg";
    item.textContent = `${c.sender}: ${c.text}`;
    box.appendChild(item);
  });
  box.scrollTop = box.scrollHeight;
}

function showSocialToast(message) {
  const toast = document.getElementById("socialToast");
  if (!toast) return;
  toast.textContent = String(message ?? "");
  toast.classList.add("show");
  clearTimeout(window._socialToastTimer);
  window._socialToastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

document.addEventListener("DOMContentLoaded", () => {
  const prefs = getUserPrefs();
  applyUserTheme(prefs.theme);
  syncPlatformConfigToUI();
  syncUserHeader();
  renderSavedPosts();
  renderLocalChats();
});