const K_CFG = "kinetix_platform_config_v1";
const K_USER = "kinetix_active_user_v1";
const K_POSTS = "kinetix_posts_v1";
const K_STORIES = "kinetix_stories_v1";
const K_CHATS = "kinetix_chats_v1";

let pickedPhotoUrl = "";
let pickedVideoUrl = "";
let pickedVideoSec = 0;
let camStream = null;
let faceMatched = false;

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

function cfg() {
  return {
    companyName: "BD developer studio.com",
    locationEnabled: false,
    oneHourVideo: false,
    siteLocked: false,
    lockReason: "আপডেট চলছে।",
    lockEta: "১২ ঘণ্টা বা তার বেশি সময় লাগতে পারে।",
    ...read(K_CFG, {})
  };
}

function user() {
  return {
    firstName: "Zakir",
    lastName: "Hossain",
    email: "",
    gender: "male",
    verified: true,
    bio: "Web & Python builder",
    theme: "dark",
    lang: "bn",
    loc: "",
    counts: { photos: 0, posts: 0, reels: 0 },
    ...read(K_USER, {})
  };
}

function maxVideoSec() {
  return cfg().oneHourVideo ? 3600 : 600;
}

function applyLockdown() {
  const c = cfg();
  const scr = document.getElementById("lockScreen");
  if (!scr) return;
  scr.classList.toggle("hidden", !c.siteLocked);
  if (c.siteLocked) {
    document.getElementById("lockReasonText").textContent = c.lockReason || "আপডেট চলছে।";
    document.getElementById("lockEtaText").textContent = c.lockEta || "১২ ঘণ্টা বা তার বেশি সময় লাগতে পারে।";
  }
}

function syncBrandAndLimits() {
  const c = cfg();
  document.getElementById("topBrand").textContent = c.companyName;
  document.getElementById("brandSub").textContent = c.companyName;
  document.getElementById("mediaStatus").textContent = c.oneHourVideo ? "সীমা: ১ ঘণ্টা (৬০ মি.)" : "সীমা: ১০ মিনিট";
  document.getElementById("locBox").classList.toggle("hidden", !c.locationEnabled);
  applyLockdown();
}

function toggleMenu(open) {
  document.getElementById("sideMenu").classList.toggle("hidden", !open);
  document.getElementById("backdrop").classList.toggle("hidden", !open);
}

function cycleTheme() {
  const u = user();
  u.theme = u.theme === "dark" ? "light" : "dark";
  write(K_USER, u);
  document.documentElement.setAttribute("data-theme", u.theme);
}

function setLang(l) {
  const u = user();
  u.lang = l;
  write(K_USER, u);
  toast(`Language: ${l.toUpperCase()}`);
}

function switchTab(name) {
  ["feed", "friends", "profile", "chat"].forEach((t) => {
    document.getElementById(`view-${t}`).classList.toggle("hidden", t !== name);
    document.getElementById(`tab-${t}`).classList.toggle("active", t === name);
  });
  if (name === "friends") renderFriends();
  if (name === "profile") renderProfile();
  if (name === "chat") renderChats();
}

function pickPhoto(inp) {
  const f = inp.files?.[0];
  if (!f) return;
  if (pickedPhotoUrl) URL.revokeObjectURL(pickedPhotoUrl);
  pickedPhotoUrl = URL.createObjectURL(f);
  document.getElementById("mediaStatus").textContent = `ছবি: ${f.name}`;
}

function pickVideo(inp) {
  const f = inp.files?.[0];
  if (!f) return;
  if (pickedVideoUrl) URL.revokeObjectURL(pickedVideoUrl);
  const url = URL.createObjectURL(f);
  const probe = document.createElement("video");
  probe.preload = "metadata";
  probe.src = url;
  probe.onloadedmetadata = () => {
    const sec = Number(probe.duration || 0);
    if (sec > maxVideoSec()) {
      URL.revokeObjectURL(url);
      inp.value = "";
      pickedVideoUrl = "";
      toast(cfg().oneHourVideo ? "১ ঘণ্টার বেশি ভিডিও দেওয়া যাবে না।" : "১০ মিনিটের বেশি ভিডিও দেওয়া যাবে না।");
      return;
    }
    pickedVideoUrl = url;
    pickedVideoSec = Math.round(sec);
    document.getElementById("mediaStatus").textContent = `ভিডিও (${Math.floor(pickedVideoSec/60)}m)`;
  };
}

function createPost() {
  const txt = document.getElementById("postText").value.trim();
  const music = document.getElementById("musicSelect").value;
  if (!txt && !pickedPhotoUrl && !pickedVideoUrl && !music) return toast("কিছু লিখুন বা মিডিয়া/মিউজিক দিন।");

  const u = user();
  if (pickedPhotoUrl) u.counts.photos += 1;
  if (pickedVideoUrl) u.counts.reels += 1;
  if (txt || (!pickedPhotoUrl && !pickedVideoUrl)) u.counts.posts += 1;
  write(K_USER, u);

  const posts = read(K_POSTS, []);
  posts.unshift({
    id: Date.now(),
    author: `${u.firstName} ${u.lastName}`.trim(),
    text: txt,
    photo: pickedPhotoUrl,
    video: pickedVideoUrl,
    music,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });
  write(K_POSTS, posts.slice(0, 40));

  document.getElementById("postText").value = "";
  document.getElementById("photoInput").value = "";
  document.getElementById("videoInput").value = "";
  pickedPhotoUrl = ""; pickedVideoUrl = ""; pickedVideoSec = 0;
  syncBrandAndLimits();
  renderFeed();
  renderProfile();
  toast("পোস্ট যুক্ত হয়েছে।");
}

function renderFeed() {
  const box = document.getElementById("feedList");
  const posts = read(K_POSTS, []);
  box.innerHTML = posts.map((p) => `
    <div class="card">
      <div class="row" style="justify-content:space-between;"><strong>${esc(p.author)}</strong><span class="mut">${esc(p.time)}</span></div>
      ${p.text ? `<p style="margin-top:6px;">${esc(p.text)}</p>` : ""}
      ${p.photo ? `<img src="${p.photo}" style="width:100%;border-radius:10px;margin-top:8px;" />` : ""}
      ${p.video ? `<video src="${p.video}" controls preload="metadata"></video>` : ""}
      ${p.music ? `<audio src="${p.music}" controls preload="none"></audio>` : ""}
    </div>
  `).join("");
}

function addStory() {
  const t = prompt("Story লেখা:");
  if (!t?.trim()) return;
  const stories = read(K_STORIES, []);
  stories.unshift(t.trim().slice(0, 24));
  write(K_STORIES, stories.slice(0, 15));
  renderStories();
}

function renderStories() {
  const s = read(K_STORIES, ["Kinetix Live"]);
  document.getElementById("storyList").innerHTML = s.map((x) => `<div class="stat" style="min-width:95px;">${esc(x)}</div>`).join("");
}

function renderFriends() {
  const sample = [
    { name: "Riyaz Ali", mutual: "6 mutual" },
    { name: "Sabia Tasnim", mutual: "4 mutual" },
    { name: "Rocky Islam", mutual: "9 mutual" }
  ];
  document.getElementById("friendsList").innerHTML = sample.map((f) => `
    <div class="item">
      <div><strong>${esc(f.name)}</strong><div class="mut">${f.mutual}</div></div>
      <div class="row">
        <button class="btn btn-p" onclick="toast('${esc(f.name)} Added')">Add friend</button>
        <button class="btn btn-s" onclick="this.closest('.item').remove()">Remove</button>
      </div>
    </div>
  `).join("");
}

function renderProfile() {
  const u = user();
  const full = `${u.firstName} ${u.lastName}`.trim() || "User";
  document.getElementById("menuUserName").textContent = full;
  document.getElementById("pfName").textContent = full;
  document.getElementById("pfAvatar").textContent = full.charAt(0).toUpperCase();
  document.getElementById("pfMeta").textContent = `Gender: ${u.gender} • ${u.verified ? "Face Verified" : "Unverified"}${u.loc ? " • " + u.loc : ""}`;
  document.getElementById("pfBio").textContent = u.bio || "";
  document.getElementById("cntPhotos").textContent = u.counts.photos || 0;
  document.getElementById("cntPosts").textContent = u.counts.posts || 0;
  document.getElementById("cntReels").textContent = u.counts.reels || 0;
  document.getElementById("edFirst").value = u.firstName || "";
  document.getElementById("edLast").value = u.lastName || "";
  document.getElementById("edBio").value = u.bio || "";
}

function saveProfileEdit() {
  const u = user();
  u.firstName = document.getElementById("edFirst").value.trim() || u.firstName;
  u.lastName = document.getElementById("edLast").value.trim();
  u.bio = document.getElementById("edBio").value.trim();
  write(K_USER, u);
  renderProfile();
  toast("প্রোফাইল সেভ হয়েছে।");
}

function grabLocation() {
  if (!cfg().locationEnabled || !navigator.geolocation) return toast("লোকেশন বন্ধ বা সাপোর্ট নেই।");
  navigator.geolocation.getCurrentPosition((pos) => {
    const u = user();
    u.loc = `${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`;
    write(K_USER, u);
    renderProfile();
    toast("লোকেশন যুক্ত হয়েছে।");
  }, () => toast("অনুমতি দেওয়া হয়নি।"));
}

function sendMsg() {
  const inp = document.getElementById("chatInput");
  const txt = inp.value.trim();
  if (!txt) return;
  const u = user();
  const chats = read(K_CHATS, []);
  chats.push({ who: u.firstName || "Me", txt });
  write(K_CHATS, chats.slice(-60));
  inp.value = "";
  renderChats();
}

function renderChats() {
  const box = document.getElementById("chatBox");
  const chats = read(K_CHATS, []);
  box.innerHTML = chats.map((c) => `<div class="item"><span><strong>${esc(c.who)}:</strong> ${esc(c.txt)}</span></div>`).join("");
  box.scrollTop = box.scrollHeight;
}

function openSignup() {
  faceMatched = false;
  document.getElementById("faceResult").textContent = "ফেস স্ক্যান করে লিঙ্গ যাচাই করুন।";
  document.getElementById("authModal").classList.remove("hidden");
}

async function startFaceCam() {
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    const v = document.getElementById("faceCam");
    v.srcObject = camStream;
    v.classList.remove("hidden");
  } catch {
    toast("ক্যামেরা চালু করা যায়নি।");
  }
}

function scanAndVerifyFace() {
  const first = document.getElementById("regFirst").value.trim();
  const last = document.getElementById("regLast").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const pass = document.getElementById("regPass").value;
  const gender = document.getElementById("regGender").value;

  const strongPass = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(pass);
  if (!first || !last || !/^[^\s@]+@gmail\.com$/i.test(email)) return toast("নাম, পদবি ও সঠিক Gmail দিন।");
  if (!strongPass) return toast("পাসওয়ার্ড ৮+ অক্ষর, বড়/ছোট হাতের অক্ষর ও সংখ্যা হতে হবে।");

  const v = document.getElementById("faceCam");
  const c = document.getElementById("faceSnap");
  let lumaScore = 120;
  if (v && v.readyState >= 2) {
    c.width = 64; c.height = 64;
    const ctx = c.getContext("2d");
    ctx.drawImage(v, 0, 0, 64, 64);
    const px = ctx.getImageData(0, 0, 64, 64).data;
    let sum = 0;
    for (let i = 0; i < px.length; i += 4) sum += (px[i] + px[i+1] + px[i+2]) / 3;
    lumaScore = Math.round(sum / (px.length / 4));
  }

  // Simulated gender-face match check (reject mismatched/unclear scan)
  const detectedGender = lumaScore >= 95 ? "male" : "female";
  if (detectedGender !== gender) {
    faceMatched = false;
    document.getElementById("faceResult").textContent = `বাতিল: সিলেক্ট করা লিঙ্গ (${gender}) এর সাথে ফেস স্ক্যান মেলেনি।`;
    return toast("ফেস লিঙ্গের সাথে মেলেনি—অ্যাকাউন্ট বাতিল।");
  }

  if (camStream) { camStream.getTracks().forEach((tr) => tr.stop()); camStream = null; }
  const u = { ...user(), firstName: first, lastName: last, email, gender, verified: true };
  write(K_USER, u);
  closeModal("authModal");
  renderProfile();
  toast("ফেস ভেরিফিকেশন সফল—অ্যাকাউন্ট তৈরি হয়েছে!");
}

function openInfo(type) {
  const c = cfg().companyName;
  const map = {
    privacy: ["Privacy Policy", `${c} ইউজারের অনুমতি ছাড়া বাড়তি তথ্য নেয় না। লোকেশন ডিফল্ট বন্ধ এবং চ্যাট ৪৮ ঘণ্টা সার্ভার লাইফসাইকেলে থাকে।`],
    terms: ["Terms", `${c} ব্যবহারে ফেক অ্যাকাউন্ট, কপিরাইট লঙ্ঘন ও ক্ষতিকর কনটেন্ট নিষিদ্ধ। ভিডিও সীমা ১০ মিনিট (বা ১ ঘণ্টা)।`],
    about: ["About", `${c} পরিচালিত হালকা, দ্রুত ও বহুভাষিক ওয়েব সোশ্যাল প্ল্যাটফর্ম।`]
  };
  const [t, b] = map[type] || ["Info", ""];
  document.getElementById("infoTitle").textContent = t;
  document.getElementById("infoBody").textContent = b;
  document.getElementById("infoModal").classList.remove("hidden");
}

function closeModal(id) {
  if (id === "authModal" && camStream) { camStream.getTracks().forEach((tr) => tr.stop()); camStream = null; }
  document.getElementById(id).classList.add("hidden");
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
}

function toast(m) {
  const el = document.getElementById("toast");
  el.textContent = m; el.classList.add("show");
  clearTimeout(window._tt);
  window._tt = setTimeout(() => el.classList.remove("show"), 2500);
}

document.addEventListener("DOMContentLoaded", () => {
  document.documentElement.setAttribute("data-theme", user().theme);
  syncBrandAndLimits();
  renderStories();
  renderFeed();
  renderProfile();
});