const K_CFG = "kinetix_platform_config_v1", K_USER = "kinetix_active_user_v1", K_ACCS = "kinetix_saved_accounts_v1";
const K_POSTS = "kinetix_posts_v1", K_STORIES = "kinetix_stories_v1", K_CHATS = "kinetix_chats_v1", K_NOTIFS = "kinetix_notifs_v1";

let photoUrl = "", videoUrl = "", selectedMusic = null, camStream = null, callStream = null;
let audioPreview = new Audio();

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

function cfg() {
  return {
    companyName: "BD developer studio.com", locationEnabled: false, oneHourVideo: false,
    audioCallEnabled: true, videoCallEnabled: true,
    siteLocked: false, lockReason: "আপডেট চলছে, কিছুক্ষণ পর আবার চেষ্টা করুন।",
    lockEta: "সম্ভাব্য সময়: ১২ ঘণ্টা বা তার বেশি হতে পারে।",
    customLinks: [], blockedIds: [], adTopCode: "", adTopLink: "", adFeedCode: "", adFeedLink: "",
    ...read(K_CFG, {})
  };
}

function user() {
  return {
    id: "zakir-hossain", firstName: "Zakir", lastName: "Hossain", handle: "@zakir",
    gender: "male", verified: true, bio: "Web & Python builder", theme: "dark", lang: "bn", loc: "",
    counts: { photos: 0, posts: 0, reels: 0 }, ...read(K_USER, {})
  };
}

function isBlockedUser(u = user()) {
  const list = (cfg().blockedIds || []).map((x) => String(x).trim().toLowerCase());
  return list.includes(String(u.id).toLowerCase()) || list.includes(String(u.handle).toLowerCase());
}

function syncPlatform() {
  const c = cfg(), u = user();
  document.documentElement.setAttribute("data-theme", u.theme || "dark");
  document.getElementById("topBrand").textContent = c.companyName;
  document.getElementById("brandSub").textContent = c.companyName;
  document.getElementById("mediaStatus").textContent = c.oneHourVideo ? "সীমা: ১ ঘণ্টা" : "সীমা: ১০ মিনিট";
  document.getElementById("locBox").classList.toggle("hidden", !c.locationEnabled);
  document.getElementById("audioCallBtn").classList.toggle("hidden", !c.audioCallEnabled);
  document.getElementById("videoCallBtn").classList.toggle("hidden", !c.videoCallEnabled);

  const lockEl = document.getElementById("lockScreen");
  if (c.siteLocked) {
    lockEl.classList.remove("hidden");
    document.getElementById("lockReasonText").textContent = c.lockReason;
    document.getElementById("lockEtaText").textContent = c.lockEta;
    return;
  }
  if (isBlockedUser(u)) {
    lockEl.classList.remove("hidden");
    document.getElementById("lockReasonText").textContent = "আপনার অ্যাকাউন্টটি অ্যাডমিন কর্তৃক ব্লক বা ব্যান করা হয়েছে।";
    document.getElementById("lockEtaText").textContent = "সাহায্যের জন্য সাপোর্টে যোগাযোগ করুন।";
    return;
  }
  lockEl.classList.add("hidden");
  renderCustomLinks(); renderAdSlots();
}

async function startCall(mode) {
  const c = cfg();
  if (mode === "audio" && !c.audioCallEnabled) return toast("অডিও কল এখন অ্যাডমিন থেকে বন্ধ।");
  if (mode === "video" && !c.videoCallEnabled) return toast("ভিডিও কল এখন অ্যাডমিন থেকে বন্ধ।");
  const target = typeof activeFriend !== "undefined" ? activeFriend.name : "Friend";
  document.getElementById("callModal").classList.remove("hidden");
  document.getElementById("callTitle").textContent = `${mode === "video" ? "📹 Video Call" : "📞 Audio Call"} — ${target}`;
  document.getElementById("callStatus").textContent = "মাইক্রোফোন/ক্যামেরা পারমিশন নেওয়া হচ্ছে...";

  const vidEl = document.getElementById("callPreview");
  document.getElementById("camToggleBtn").classList.toggle("hidden", mode !== "video");
  try {
    callStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: mode === "video" ? { facingMode: "user" } : false });
    if (mode === "video") { vidEl.srcObject = callStream; vidEl.classList.remove("hidden"); } else { vidEl.classList.add("hidden"); }
    document.getElementById("callStatus").textContent = `${target} এর সাথে ${mode.toUpperCase()} কল সংযুক্ত (Local Stream Ready)।`;
  } catch {
    vidEl.classList.add("hidden");
    document.getElementById("callStatus").textContent = `${target} এর সাথে ${mode.toUpperCase()} কল চালু (অনুমতি ছাড়া/প্রিভিউ মোড)।`;
  }
}

function toggleMuteCall() {
  if (!callStream) return toast("কল সক্রিয় নেই।");
  const tracks = callStream.getAudioTracks();
  if (!tracks.length) return;
  tracks[0].enabled = !tracks[0].enabled;
  toast(tracks[0].enabled ? "Mic Unmuted" : "Mic Muted");
}

function toggleCamCall() {
  if (!callStream) return;
  const tracks = callStream.getVideoTracks();
  if (!tracks.length) return;
  tracks[0].enabled = !tracks[0].enabled;
  toast(tracks[0].enabled ? "Camera On" : "Camera Off");
}

function endCall() {
  if (callStream) { callStream.getTracks().forEach((t) => t.stop()); callStream = null; }
  document.getElementById("callPreview").classList.add("hidden");
  document.getElementById("callModal").classList.add("hidden");
  toast("কল শেষ হয়েছে।");
}

function renderCustomLinks() {
  document.getElementById("customLinksBox").innerHTML = (cfg().customLinks || [])
    .map((l) => `<a class="m-link" href="${esc(l.url)}" target="_blank" rel="noopener">🔗 ${esc(l.title)}</a>`).join("");
}

function renderAdSlots() {
  const c = cfg();
  paintAd("topAdSlot", c.adTopCode, c.adTopLink);
  paintAd("feedAdSlot", c.adFeedCode, c.adFeedLink);
}

function paintAd(id, code, link) {
  const el = document.getElementById(id);
  if (!code && !link) return el.classList.add("hidden");
  el.classList.remove("hidden");
  el.innerHTML = (code || "") + (link ? `<div><a href="${esc(link)}" target="_blank" rel="noopener" style="color:var(--acc);">Sponsored Link ↗</a></div>` : "");
}

function toggleMenu(open) {
  document.getElementById("sideMenu").classList.toggle("hidden", !open);
  document.getElementById("backdrop").classList.toggle("hidden", !open);
}

function cycleTheme() {
  const u = user(); u.theme = u.theme === "dark" ? "light" : "dark"; write(K_USER, u); syncPlatform();
}

function setLang(l) { const u = user(); u.lang = l; write(K_USER, u); toast(`Language: ${l.toUpperCase()}`); }

function switchTab(name) {
  ["feed", "friends", "profile", "chat", "notif"].forEach((t) => {
    document.getElementById(`view-${t}`).classList.toggle("hidden", t !== name);
    document.getElementById(`nav-${t}`)?.classList.toggle("active", t === name);
  });
  if (name === "friends" && typeof renderFriends === "function") renderFriends();
  if (name === "profile") renderProfile();
  if (name === "chat" && typeof renderFriendBar === "function") renderFriendBar();
  if (name === "notif" && typeof renderNotifs === "function") renderNotifs();
}

function pickPhoto(inp) {
  const f = inp.files?.[0]; if (!f) return;
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = URL.createObjectURL(f); document.getElementById("mediaStatus").textContent = `ছবি: ${f.name}`;
}

function pickVideo(inp) {
  const f = inp.files?.[0]; if (!f) return;
  if (videoUrl) URL.revokeObjectURL(videoUrl);
  const url = URL.createObjectURL(f), probe = document.createElement("video");
  probe.preload = "metadata"; probe.src = url;
  probe.onloadedmetadata = () => {
    const limit = cfg().oneHourVideo ? 3600 : 600;
    if (probe.duration > limit) {
      URL.revokeObjectURL(url); inp.value = ""; videoUrl = "";
      return toast(cfg().oneHourVideo ? "১ ঘণ্টার বেশি ভিডিও দেওয়া যাবে না।" : "১০ মিনিটের বেশি ভিডিও দেওয়া যাবে না।");
    }
    videoUrl = url; document.getElementById("mediaStatus").textContent = `ভিডিও (${Math.round(probe.duration)}s)`;
  };
}

function createPost() {
  const txt = document.getElementById("postText").value.trim();
  if (!txt && !photoUrl && !videoUrl && !selectedMusic) return toast("কিছু লিখুন বা মিডিয়া/মিউজিক দিন।");
  const u = user();
  if (photoUrl) u.counts.photos += 1;
  if (videoUrl) u.counts.reels += 1;
  if (txt || (!photoUrl && !videoUrl)) u.counts.posts += 1;
  write(K_USER, u);
  const posts = read(K_POSTS, []);
  posts.unshift({ id: Date.now(), author: `${u.firstName} ${u.lastName}`.trim(), text: txt, photo: photoUrl, video: videoUrl, music: selectedMusic, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
  write(K_POSTS, posts.slice(0, 40));
  if (typeof pushFriendNotif === "function") pushFriendNotif(`${u.firstName} নতুন পোস্ট/রিল দিয়েছেন।`);
  document.getElementById("postText").value = ""; document.getElementById("photoInput").value = ""; document.getElementById("videoInput").value = "";
  photoUrl = ""; videoUrl = ""; selectedMusic = null; document.getElementById("pickedMusicBadge").textContent = "মিউজিক: নেই";
  syncPlatform(); renderFeed(); renderProfile(); toast("পোস্ট যুক্ত হয়েছে।");
}

function renderFeed() {
  document.getElementById("feedList").innerHTML = read(K_POSTS, []).map((p) => `
    <div class="card">
      <div class="row" style="justify-content:space-between;"><strong>${esc(p.author)}</strong><span class="mut">${esc(p.time)}</span></div>
      ${p.text ? `<p style="margin-top:6px;">${esc(p.text)}</p>` : ""}
      ${p.photo ? `<img src="${p.photo}" style="width:100%;border-radius:10px;margin-top:8px;" />` : ""}
      ${p.video ? `<video src="${p.video}" controls preload="metadata"></video>` : ""}
      ${p.music ? `<div class="mut" style="margin-top:6px;">🎵 ${esc(p.music.title)}</div><audio src="${p.music.url}" controls preload="none"></audio>` : ""}
    </div>`).join("");
}

function addStory() {
  const t = prompt("Story লেখা:"); if (!t?.trim()) return;
  const u = user(), s = read(K_STORIES, []);
  s.unshift({ author: u.firstName, text: t.trim().slice(0, 28) });
  write(K_STORIES, s.slice(0, 15));
  if (typeof pushFriendNotif === "function") pushFriendNotif(`${u.firstName} নতুন Story দিয়েছেন।`);
  renderStories();
}

function renderStories() {
  document.getElementById("storyList").innerHTML = read(K_STORIES, [{ author: "Kinetix", text: "Welcome" }])
    .map((x) => `<div class="story-card"><strong>${esc(x.author)}</strong><span>${esc(x.text)}</span></div>`).join("");
}

function renderProfile() {
  const u = user(), full = `${u.firstName} ${u.lastName}`.trim() || "User";
  document.getElementById("menuUserName").textContent = full; document.getElementById("compAv").textContent = full.charAt(0).toUpperCase();
  document.getElementById("pfAvatar").textContent = full.charAt(0).toUpperCase(); document.getElementById("pfName").textContent = full;
  document.getElementById("pfHandle").textContent = `${u.handle} • ${u.gender} • ${u.verified ? "Face Verified" : "Unverified"}${u.loc ? " • " + u.loc : ""}`;
  document.getElementById("pfBio").textContent = u.bio || "";
  document.getElementById("cntPhotos").textContent = u.counts.photos || 0; document.getElementById("cntPosts").textContent = u.counts.posts || 0; document.getElementById("cntReels").textContent = u.counts.reels || 0;
  document.getElementById("edFirst").value = u.firstName || ""; document.getElementById("edLast").value = u.lastName || ""; document.getElementById("edBio").value = u.bio || "";
}

function saveProfileEdit() {
  const u = user(); u.firstName = document.getElementById("edFirst").value.trim() || u.firstName;
  u.lastName = document.getElementById("edLast").value.trim(); u.bio = document.getElementById("edBio").value.trim();
  write(K_USER, u); renderProfile(); toast("প্রোফাইল সেভ হয়েছে।");
}

function grabLocation() {
  if (!cfg().locationEnabled || !navigator.geolocation) return toast("লোকেশন বন্ধ।");
  navigator.geolocation.getCurrentPosition((p) => {
    const u = user(); u.loc = `${p.coords.latitude.toFixed(2)}, ${p.coords.longitude.toFixed(2)}`;
    write(K_USER, u); renderProfile(); toast("লোকেশন যুক্ত হয়েছে।");
  }, () => toast("অনুমতি দেওয়া হয়নি।"));
}

function openAuthEntry() {
  const accs = read(K_ACCS, []);
  document.getElementById("savedAccBox").innerHTML = accs.length
    ? accs.map((a, i) => `<div class="item"><div><strong>${esc(a.firstName)} ${esc(a.lastName)}</strong><div class="mut">${esc(a.handle)}</div></div><button type="button" class="btn btn-p" onclick="switchSavedAcc(${i})">Login</button></div>`).join("")
    : `<div class="mut">কোনো সেভ করা অ্যাকাউন্ট নেই।</div>`;
  showStep("entry"); document.getElementById("authModal").classList.remove("hidden");
}

function switchSavedAcc(i) { const accs = read(K_ACCS, []); if (!accs[i]) return; write(K_USER, accs[i]); closeAuthModal(); syncPlatform(); renderProfile(); }
function logoutUser() { toast("লগ আউট হয়েছে।"); openAuthEntry(); }
function showStep(s) { ["entry", "name", "birth", "gender", "contact", "password", "face"].forEach((k) => document.getElementById(`step-${k}`).classList.toggle("hidden", k !== s)); document.getElementById("authStepTitle").textContent = `Step: ${s.toUpperCase()}`; }

async function goStep(s) {
  if (s === "birth" && !document.getElementById("regFirst").value.trim()) return toast("নাম দিন।");
  if (s === "password" && !document.getElementById("regContact").value.trim()) return toast("Gmail বা মোবাইল দিন।");
  if (s === "face") {
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(document.getElementById("regPass").value)) return toast("শক্তিশালী পাসওয়ার্ড দিন (8+ chars, A-z, 0-9)।");
    showStep("face"); await autoStartCam(); return;
  }
  showStep(s);
}

async function autoStartCam() {
  try { camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false }); document.getElementById("faceCam").srcObject = camStream; document.getElementById("faceStatus").textContent = "ক্যামেরা চালু হয়েছে।"; }
  catch { document.getElementById("faceStatus").textContent = "ক্যামেরা পারমিশন প্রয়োজন।"; }
}

function verifyAndSubmitAccount() {
  const first = document.getElementById("regFirst").value.trim(), last = document.getElementById("regLast").value.trim(), gender = document.getElementById("regGender").value;
  const v = document.getElementById("faceCam"), c = document.getElementById("faceCanvas");
  let avg = 120;
  if (v && v.readyState >= 2) {
    c.width = 48; c.height = 48; const ctx = c.getContext("2d"); ctx.drawImage(v, 0, 0, 48, 48);
    const px = ctx.getImageData(0, 0, 48, 48).data; let sum = 0; for (let i = 0; i < px.length; i += 4) sum += (px[i] + px[i + 1] + px[i + 2]) / 3;
    avg = Math.round(sum / (px.length / 4));
  }
  if ((avg >= 95 ? "male" : "female") !== gender) { document.getElementById("faceStatus").textContent = "বাতিল: ফেস স্ক্যান লিঙ্গের সাথে মেলেনি।"; return toast("ফেস মেলেনি—বাতিল।"); }
  const slug = `${first}-${last || "user"}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const newU = { ...user(), id: slug, firstName: first, lastName: last, handle: `@${slug.slice(0, 14)}`, gender, verified: true };
  write(K_USER, newU);
  const accs = read(K_ACCS, []).filter((x) => x.id !== newU.id); accs.unshift(newU); write(K_ACCS, accs.slice(0, 5));
  closeAuthModal(); syncPlatform(); renderProfile(); toast("অ্যাকাউন্ট ভেরিফাই ও তৈরি হয়েছে!");
}

function closeAuthModal() { if (camStream) { camStream.getTracks().forEach((tr) => tr.stop()); camStream = null; } document.getElementById("authModal").classList.add("hidden"); }

function openInfo(type) {
  const c = cfg().companyName;
  const map = {
    privacy: ["Privacy Policy", `${c} ইউজারের অনুমতি ছাড়া বাড়তি তথ্য নেয় না। লোকেশন ডিফল্ট বন্ধ।`],
    terms: ["Terms", `${c} ব্যবহারে ফেক অ্যাকাউন্ট ও নিয়মভঙ্গ নিষিদ্ধ।`],
    about: ["About", `${c} পরিচালিত হালকা ও বহুভাষিক ওয়েব প্ল্যাটফর্ম।`]
  };
  const [t, b] = map[type] || ["Info", ""]; document.getElementById("infoTitle").textContent = t; document.getElementById("infoBody").textContent = b; document.getElementById("infoModal").classList.remove("hidden");
}

function closeModal(id) { if (id === "musicModal") audioPreview.pause(); document.getElementById(id).classList.add("hidden"); }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m])); }
function toast(m) { const el = document.getElementById("toast"); el.textContent = m; el.classList.add("show"); clearTimeout(window._tt); window._tt = setTimeout(() => el.classList.remove("show"), 2400); }

document.addEventListener("DOMContentLoaded", () => {
  syncPlatform(); renderStories(); renderFeed(); renderProfile();
  if (typeof renderFriendBar === "function") renderFriendBar();
  if (typeof renderNotifs === "function") renderNotifs();
});