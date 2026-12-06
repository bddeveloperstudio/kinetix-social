const KINETIX_SEC_KEY = "kinetix_security_state_v1";
const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
const BLOCKED_TERMS = ["badword", "stupid", "idiot", "ফালতু", "গালাগালি"];

function defaultSecurityState() {
  return {
    userBanUntil: 0,
    lockdownUntil: 0,
    lockdownReason: "",
    failedAttempts: 0
  };
}

function getSecurityState() {
  try {
    const raw = localStorage.getItem(KINETIX_SEC_KEY);
    if (!raw) return defaultSecurityState();
    return { ...defaultSecurityState(), ...JSON.parse(raw) };
  } catch {
    return defaultSecurityState();
  }
}

function saveSecurityState(sec) {
  localStorage.setItem(KINETIX_SEC_KEY, JSON.stringify(sec));
}

function escapeHtmlSafe(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeImageUrl(url) {
  const clean = String(url ?? "").trim();
  if (!clean) return "";
  try {
    const parsed = new URL(clean);
    if (parsed.protocol === "https:") {
      return parsed.href;
    }
    return "";
  } catch {
    return "";
  }
}

function hasViolationTerm(text) {
  const lower = String(text ?? "").toLowerCase();
  return BLOCKED_TERMS.some((term) => lower.includes(term.toLowerCase()));
}

function isLockdownActive() {
  const sec = getSecurityState();
  return Date.now() < (sec.lockdownUntil || 0);
}

function isUserBanned24h() {
  const sec = getSecurityState();
  return Date.now() < (sec.userBanUntil || 0);
}

function activateLockdown24h(reason) {
  const sec = getSecurityState();
  sec.lockdownUntil = Date.now() + TWENTY_FOUR_HOURS;
  sec.lockdownReason = reason || "অননুমোদিত প্রবেশ বা সন্দেহজনক আচরণ শনাক্ত হয়েছে।";
  sec.failedAttempts = 0;
  saveSecurityState(sec);
  renderSecurityOverlays();
}

function registerSuspiciousAttempt(reason) {
  const sec = getSecurityState();
  sec.failedAttempts = (sec.failedAttempts || 0) + 1;
  saveSecurityState(sec);
  if (sec.failedAttempts >= 3) {
    activateLockdown24h(reason);
    return true;
  }
  return false;
}

function triggerUserBan24h() {
  const sec = getSecurityState();
  sec.userBanUntil = Date.now() + TWENTY_FOUR_HOURS;
  saveSecurityState(sec);
  renderSecurityOverlays();
  showToast("খারাপ কথা শনাক্ত হয়েছে! ২৪ ঘণ্টার জন্য অটো ব্লক চালু হয়েছে।");
}

function formatRemainingTime(targetMs) {
  const diff = Math.max(0, targetMs - Date.now());
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m`;
}

function renderSecurityOverlays() {
  const sec = getSecurityState();
  const lockdownEl = document.getElementById("lockdownScreen");
  const reasonEl = document.getElementById("lockdownReason");
  const timerEl = document.getElementById("lockdownTimer");
  const banBanner = document.getElementById("userBanBanner");
  const banTimer = document.getElementById("userBanTimer");
  const badge = document.getElementById("accountBadge");

  if (lockdownEl) {
    if (isLockdownActive()) {
      lockdownEl.classList.remove("hidden");
      if (reasonEl) reasonEl.textContent = sec.lockdownReason;
      if (timerEl) timerEl.textContent = `Private Mode Remaining: ${formatRemainingTime(sec.lockdownUntil)}`;
    } else {
      lockdownEl.classList.add("hidden");
    }
  }

  if (banBanner) {
    if (isUserBanned24h()) {
      banBanner.classList.remove("hidden");
      if (banTimer) banTimer.textContent = `বাকি সময়: ${formatRemainingTime(sec.userBanUntil)}`;
      if (badge) badge.textContent = "Blocked 24h";
    } else {
      banBanner.classList.add("hidden");
      if (badge) badge.textContent = "Verified";
    }
  }
}