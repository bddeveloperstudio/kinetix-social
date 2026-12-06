const I18N_LANG_KEY = "kinetix_lang_v1";

const KINETIX_TRANSLATIONS = {
  bn: {
    dir: "ltr",
    appTitle: "Kinetix Social — BD developer studio.com",
    navHome: "Home",
    navFeed: "Feed",
    navChats: "Chats",
    navAbout: "About",
    navPrivacy: "Privacy",
    logout: "Logout"
  },
  en: {
    dir: "ltr",
    appTitle: "Kinetix Social — BD developer studio.com",
    navHome: "Home",
    navFeed: "Feed",
    navChats: "Chats",
    navAbout: "About",
    navPrivacy: "Privacy",
    logout: "Logout"
  },
  hi: {
    dir: "ltr",
    appTitle: "Kinetix Social — BD developer studio.com",
    navHome: "Home",
    navFeed: "Feed",
    navChats: "Chats",
    navAbout: "About",
    navPrivacy: "Privacy",
    logout: "Logout"
  },
  ar: {
    dir: "rtl",
    appTitle: "Kinetix Social — BD developer studio.com",
    navHome: "Home",
    navFeed: "Feed",
    navChats: "Chats",
    navAbout: "About",
    navPrivacy: "Privacy",
    logout: "Logout"
  },
  es: {
    dir: "ltr",
    appTitle: "Kinetix Social — BD developer studio.com",
    navHome: "Home",
    navFeed: "Feed",
    navChats: "Chats",
    navAbout: "About",
    navPrivacy: "Privacy",
    logout: "Logout"
  },
  fr: {
    dir: "ltr",
    appTitle: "Kinetix Social — BD developer studio.com",
    navHome: "Home",
    navFeed: "Feed",
    navChats: "Chats",
    navAbout: "About",
    navPrivacy: "Privacy",
    logout: "Logout"
  }
};

function getCurrentLanguage() {
  const saved = localStorage.getItem(I18N_LANG_KEY) || "bn";
  return KINETIX_TRANSLATIONS[saved] ? saved : "bn";
}

function applyLanguageDirection(langCode) {
  const pack = KINETIX_TRANSLATIONS[langCode] || KINETIX_TRANSLATIONS.bn;
  document.documentElement.lang = langCode;
  document.documentElement.dir = pack.dir;
  document.title = pack.appTitle;

  const selectEl = document.getElementById("langSelect");
  if (selectEl) selectEl.value = langCode;

  const navMap = {
    hubView: pack.navHome,
    feedView: pack.navFeed,
    chatView: pack.navChats,
    aboutView: pack.navAbout,
    privacyView: pack.navPrivacy
  };

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    const viewKey = btn.getAttribute("data-view");
    if (viewKey && navMap[viewKey]) {
      btn.textContent = navMap[viewKey];
    }
  });
}

function setLanguage(langCode) {
  const safeLang = KINETIX_TRANSLATIONS[langCode] ? langCode : "bn";
  localStorage.setItem(I18N_LANG_KEY, safeLang);
  applyLanguageDirection(safeLang);
  if (typeof showToast === "function") {
    showToast(`Language: ${safeLang.toUpperCase()}`);
  }
}