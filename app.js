const SESSION_STORAGE_KEY = "kinetix_session_v1";

function getActiveSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.email && parsed.name ? parsed : null;
  } catch {
    return null;
  }
}

function saveActiveSession(sessionObj) {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionObj));
}

function openAuthModal() {
  const modal = document.getElementById("authModal");
  if (modal) modal.classList.add("active");
}

function closeAuthModal() {
  const modal = document.getElementById("authModal");
  if (modal) modal.classList.remove("active");
}

function showResetView(showReset) {
  const loginBox = document.getElementById("authLoginBox");
  const resetBox = document.getElementById("authResetBox");
  const feedback = document.getElementById("resetFeedback");
  if (feedback) feedback.classList.add("hidden");
  if (loginBox) loginBox.classList.toggle("hidden", Boolean(showReset));
  if (resetBox) resetBox.classList.toggle("hidden", !showReset);
}

function submitLoginForm() {
  if (isLockdownActive()) return;

  const name = String(document.getElementById("userNameInput")?.value ?? "").trim();
  const email = String(document.getElementById("userEmailInput")?.value ?? "").trim();
  const password = String(document.getElementById("userPassInput")?.value ?? "");
  const agreed = Boolean(document.getElementById("acceptTermsBox")?.checked);

  if (!name || !email || password.length < 6) {
    const locked = registerSuspiciousAttempt("অসম্পূর্ণ বা ভুল লগইন চেষ্টার কারণে ২৪ ঘণ্টার প্রাইভেট লকডাউন চালু হয়েছে।");
    if (!locked) {
      showToast("নাম, বৈধ ইমেইল এবং কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।");
    }
    return;
  }

  if (!agreed) {
    showToast("প্রবেশ করতে নিয়ম ও শর্তে সম্মতি দিতে হবে।");
    return;
  }

  saveActiveSession({ name, email, loggedInAt: Date.now() });
  closeAuthModal();
  renderHubAccountInfo();
  showToast("সেশন সেভ হয়েছে—বারবার লগইন করতে হবে না।");
}

function submitPasswordReset() {
  const email = String(document.getElementById("resetEmailInput")?.value ?? "").trim();
  const feedback = document.getElementById("resetFeedback");
  if (!email || !email.includes("@")) {
    showToast("সঠিক রেজিস্টার্ড ইমেইল দিন।");
    return;
  }

  if (feedback) {
    feedback.classList.remove("hidden");
    feedback.textContent = `${email} ঠিকানায় পাসওয়ার্ড রিসেট নির্দেশনা পাঠানো হয়েছে (Firebase Auth রিসেট লিংকের সাথে যুক্ত হবে)।`;
  }
}

function logoutSession() {
  localStorage.removeItem(SESSION_STORAGE_KEY);
  renderHubAccountInfo();
  openAuthModal();
}

function switchView(viewId) {
  if (isLockdownActive()) return;
  if (!getActiveSession()) {
    openAuthModal();
    return;
  }

  document.querySelectorAll(".view-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === viewId);
  });

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-view") === viewId);
  });
}

function renderHubAccountInfo() {
  const el = document.getElementById("hubAccountSummary");
  if (!el) return;
  const session = getActiveSession();
  if (!session) {
    el.textContent = "লগইন করলে আপনার অ্যাকাউন্ট ও সেশন স্ট্যাটাস এখানে দেখাবে।";
    return;
  }
  el.textContent = `${session.name} (${session.email}) • Session Active • Brand: BD developer studio.com`;
}

function showToast(message) {
  const toast = document.getElementById("toastBanner");
  if (!toast) return;
  toast.textContent = String(message ?? "");
  toast.classList.add("show");
  clearTimeout(window._kinetixToastTimer);
  window._kinetixToastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

document.addEventListener("DOMContentLoaded", () => {
  applyLanguageDirection(getCurrentLanguage());
  renderSecurityOverlays();
  renderHubAccountInfo();
  renderFeedStream();
  renderFriendsAndChat();

  if (!isLockdownActive() && getActiveSession()) {
    closeAuthModal();
  }
});