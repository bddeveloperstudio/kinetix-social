const K_CFG = "kinetix_platform_config_v1", K_USER = "kinetix_active_user_v1", K_ACCS = "kinetix_saved_accounts_v1", K_DIR = "kinetix_users_directory_v1";
const K_POSTS = "kinetix_posts_v1", K_STORIES = "kinetix_stories_v1", K_CHATS = "kinetix_chats_v1", K_NOTIFS = "kinetix_notifs_v1";

let photoUrl = "", videoUrl = "", selectedMusic = null, camStream = null, callStream = null, faceCaptured = false;
let audioPreview = new Audio();

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

function cfg() {
  return {
    companyName: "BD developer studio.com", locationEnabled: false, oneHourVideo: false,
    audioCallEnabled: true, videoCallEnabled: true, messengerEnabled: true, reelsEnabled: true, postsEnabled: true, storiesEnabled: true,
    siteLocked: false, lockReason: "আপডেট চলছে, কিছুক্ষণ পর আবার চেষ্টা করুন।", lockEta: "সম্ভাব্য সময়: ১২ ঘণ্টা বা তার বেশি হতে পারে।",
    customLinks: [], blockedIds: [], adTopCode: "", adTopLink: "", adFeedCode: "", adFeedLink: "",
    reqFollowers: 1000, reqPosts: 5, reqViews: 5000, creatorSharePct: 40, minPayoutUsd: 50,
    gatewayProvider: "bank_wire_gateway", autoPayoutEnabled: false, gatewayEndpoint: "", ...read(K_CFG, {})
  };
}

function user() {
  return {
    id: "zakir-hossain", firstName: "Zakir", lastName: "Hossain", handle: "@zakir",
    contact: "", password: "", gender: "male", verified: true, avatarImg: "", coverImg: "",
    bio: "Web & Python builder", theme: "dark", lang: "bn", country: "Bangladesh", place: "Saidpur", loc: "",
    profilePage: null, bankRef: "", lastPayoutReq: "", savedIds: [],
    counts: { photos: 0, posts: 0, reels: 0 }, ...read(K_USER, {})
  };
}

function syncUserToDirectory(u = user()) {
  const dir = read(K_DIR, []), fullName = `${u.firstName} ${u.lastName}`.trim() || "User";
  const rec = { id: u.id, name: fullName, handle: u.handle, country: u.country || "Bangladesh", place: u.place || "Saidpur", hasPage: Boolean(u.profilePage), updatedAt: new Date().toLocaleDateString() };
  write(K_DIR, [rec, ...dir.filter((x) => x.id !== rec.id)].slice(0, 200));
}

function populateLangAndCountrySelects() {
  const u = user(), langSel = document.getElementById("langSelect"), cSel = document.getElementById("countrySelect");
  if (langSel && typeof ALL_LANGUAGES !== "undefined") { langSel.innerHTML = ALL_LANGUAGES.map((l) => `<option value="${l.code}">${l.label}</option>`).join(""); langSel.value = u.lang || "bn"; }
  if (cSel && typeof ALL_COUNTRIES !== "undefined") { cSel.innerHTML = ALL_COUNTRIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join(""); cSel.value = u.country || "Bangladesh"; renderCountryPlacesStrip(cSel.value, u.place || ""); }
}

function renderCountryPlacesStrip(countryName, activePlace = "") {
  const strip = document.getElementById("countryPlacesStrip"); if (!strip || typeof getPlacesForCountry !== "function") return;
  strip.innerHTML = getPlacesForCountry(countryName).map((pl) => `<button type="button" class="place-chip ${pl.toLowerCase() === String(activePlace).toLowerCase() ? "active" : ""}" onclick="pickCountryPlace('${esc(pl)}')">${esc(pl)}</button>`).join("");
}

function onCountryChanged(countryName) {
  const u = user(); u.country = countryName;
  const places = typeof getPlacesForCountry === "function" ? getPlacesForCountry(countryName) : [];
  if (!places.map((x) => x.toLowerCase()).includes(String(u.place || "").toLowerCase())) u.place = places[0] || "";
  const inp = document.getElementById("edPlace"); if (inp) inp.value = u.place;
  write(K_USER, u); syncUserToDirectory(u); renderCountryPlacesStrip(countryName, u.place);
}

function pickCountryPlace(placeName) {
  const u = user(); u.place = placeName;
  const inp = document.getElementById("edPlace"); if (inp) inp.value = placeName;
  write(K_USER, u); syncUserToDirectory(u); renderCountryPlacesStrip(u.country || "Bangladesh", placeName);
}

function applyLanguage(langCode) {
  const code = langCode || "bn", dict = typeof getDict === "function" ? getDict(code) : {};
  document.documentElement.setAttribute("lang", code); document.documentElement.setAttribute("dir", code === "ar" ? "rtl" : "ltr");
  const sel = document.getElementById("langSelect"); if (sel) sel.value = code;
  document.querySelectorAll("[data-i18n]").forEach((el) => { const k = el.getAttribute("data-i18n"); if (dict[k]) el.textContent = dict[k]; });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { const k = el.getAttribute("data-i18n-ph"); if (dict[k]) el.setAttribute("placeholder", dict[k]); });
  if (typeof renderProfilePageBox === "function") renderProfilePageBox();
  renderStories(); renderFeed();
}

function setLang(l) { const u = user(); u.lang = l || "bn"; write(K_USER, u); applyLanguage(u.lang); toast(`Language: ${u.lang.toUpperCase()}`); }

function togglePostLike(postId) { const posts = read(K_POSTS, []), p = posts.find((x) => x.id === postId); if (!p) return; p.liked = !p.liked; p.likes = Math.max(0, (Number(p.likes) || 0) + (p.liked ? 1 : -1)); write(K_POSTS, posts); renderFeed(); }
function addPostComment(postId) { const inp = document.getElementById(`cmt-inp-${postId}`), txt = inp?.value.trim(); if (!txt) return toast("কমেন্ট লিখুন।"); const posts = read(K_POSTS, []), p = posts.find((x) => x.id === postId); if (!p) return; p.comments = Array.isArray(p.comments) ? p.comments : []; p.comments.push({ by: user().firstName || "User", text: txt }); write(K_POSTS, posts); renderFeed(); }
function sharePost(postId) { const posts = read(K_POSTS, []), p = posts.find((x) => x.id === postId); if (!p) return; p.shares = (Number(p.shares) || 0) + 1; write(K_POSTS, posts); if (navigator.clipboard) navigator.clipboard.writeText(`${location.href.split("#")[0]}#post-${postId}`).catch(() => {}); renderFeed(); toast("শেয়ার লিংক কপি হয়েছে!"); }
function toggleSavePost(postId) { const u = user(); u.savedIds = Array.isArray(u.savedIds) ? u.savedIds : []; const idx = u.savedIds.indexOf(postId); if (idx >= 0) { u.savedIds.splice(idx, 1); toast("Saved থেকে সরানো হয়েছে।"); } else { u.savedIds.push(postId); toast("Saved তালিকায় যুক্ত হয়েছে।"); } write(K_USER, u); renderFeed(); }

function toggleStoryLike() { const s = read(K_STORIES, []); if (!s.length) return; s[0].likes = (Number(s[0].likes) || 0) + 1; write(K_STORIES, s); renderStories(); }
function addStoryComment() { const inp = document.getElementById("storyCmtInp"), txt = inp?.value.trim(); if (!txt) return; const s = read(K_STORIES, []); if (!s.length) return; s[0].comments = Array.isArray(s[0].comments) ? s[0].comments : []; s[0].comments.push({ by: user().firstName || "User", text: txt }); write(K_STORIES, s); inp.value = ""; renderStories(); }
function shareStory() { const s = read(K_STORIES, []); if (!s.length) return; s[0].shares = (Number(s[0].shares) || 0) + 1; write(K_STORIES, s); renderStories(); toast("Story শেয়ার হয়েছে!"); }
function saveStoryItem() { const s = read(K_STORIES, []); if (!s.length) return; s[0].saved = !s[0].saved; write(K_STORIES, s); renderStories(); toast(s[0].saved ? "Story Saved!" : "Story Unsaved"); }

function isBlockedUser(u = user()) { const list = (cfg().blockedIds || []).map((x) => String(x).trim().toLowerCase()); return list.includes(String(u.id).toLowerCase()) || list.includes(String(u.handle).toLowerCase()); }

function syncPlatform() {
  const c = cfg(), u = user();
  populateLangAndCountrySelects(); document.documentElement.setAttribute("data-theme", u.theme || "dark"); applyLanguage(u.lang || "bn");
  document.getElementById("topBrand").textContent = c.companyName; document.getElementById("brandSub").textContent = c.companyName;
  document.getElementById("mediaStatus").textContent = c.oneHourVideo ? "সীমা: ১ ঘণ্টা" : "সীমা: ১০ মিনিট";
  document.getElementById("locBox").classList.toggle("hidden", !c.locationEnabled);
  document.getElementById("audioCallBtn").classList.toggle("hidden", !c.audioCallEnabled); document.getElementById("videoCallBtn").classList.toggle("hidden", !c.videoCallEnabled);
  document.getElementById("postComposerCard").classList.toggle("hidden", c.postsEnabled === false); document.getElementById("reelUploadLabel").classList.toggle("hidden", c.reelsEnabled === false);
  document.getElementById("storySectionCard").classList.toggle("hidden", c.storiesEnabled === false); document.getElementById("createStoryBtn").classList.toggle("hidden", c.storiesEnabled === false);
  document.getElementById("nav-chat").classList.toggle("hidden", c.messengerEnabled === false);
  const lockEl = document.getElementById("lockScreen");
  if (c.siteLocked) { lockEl.classList.remove("hidden"); document.getElementById("lockReasonText").textContent = c.lockReason; document.getElementById("lockEtaText").textContent = c.lockEta; return; }
  if (isBlockedUser(u)) { lockEl.classList.remove("hidden"); document.getElementById("lockReasonText").textContent = "আপনার অ্যাকাউন্টটি ব্লক বা ব্যান করা হয়েছে।"; document.getElementById("lockEtaText").textContent = "সাপোর্টে যোগাযোগ করুন।"; return; }
  lockEl.classList.add("hidden"); syncUserToDirectory(u); renderCustomLinks(); renderAdSlots();
}

function pickProfileImage(inp, kind) {
  const f = inp.files?.[0]; if (!f) return; const r = new FileReader();
  r.onload = () => { const u = user(); if (kind === "avatar") u.avatarImg = String(r.result || ""); else u.coverImg = String(r.result || ""); u.counts.photos = (u.counts.photos || 0) + 1; write(K_USER, u); renderProfile(); toast(kind === "avatar" ? "প্রোফাইল ছবি যুক্ত হয়েছে।" : "কভার ছবি যুক্ত হয়েছে।"); };
  r.readAsDataURL(f);
}

function renderProfile() {
  const u = user(), full = `${u.firstName} ${u.lastName}`.trim() || "User", geoTag = [u.place, u.country].filter(Boolean).join(", ");
  document.getElementById("menuUserName").textContent = full; document.getElementById("compAv").textContent = full.charAt(0).toUpperCase();
  const av = document.getElementById("pfAvatar"); if (u.avatarImg) av.innerHTML = `<img src="${u.avatarImg}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`; else av.textContent = full.charAt(0).toUpperCase();
  const cov = document.getElementById("pfCover"); if (u.coverImg) { cov.style.backgroundImage = `url("${u.coverImg}")`; cov.style.backgroundSize = "cover"; cov.style.backgroundPosition = "center"; } else { cov.style.backgroundImage = ""; cov.style.background = "var(--grad)"; }
  document.getElementById("pfName").textContent = full;
  document.getElementById("pfHandle").textContent = `${u.handle} • ${geoTag || "Global"} • ${u.verified ? "Face Verified" : "Unverified"}${u.loc ? " • GPS " + u.loc : ""}`;
  document.getElementById("pfBio").textContent = u.bio || "";
  document.getElementById("cntPhotos").textContent = u.counts.photos || 0; document.getElementById("cntPosts").textContent = u.counts.posts || 0; document.getElementById("cntReels").textContent = u.counts.reels || 0;
  document.getElementById("edFirst").value = u.firstName || ""; document.getElementById("edLast").value = u.lastName || ""; document.getElementById("edBio").value = u.bio || ""; document.getElementById("edPlace").value = u.place || "";
  populateLangAndCountrySelects(); if (typeof renderProfilePageBox === "function") renderProfilePageBox();
}

function saveProfileEdit() {
  const u = user();
  u.firstName = document.getElementById("edFirst").value.trim() || u.firstName; u.lastName = document.getElementById("edLast").value.trim(); u.bio = document.getElementById("edBio").value.trim();
  u.country = document.getElementById("countrySelect")?.value || u.country || "Bangladesh"; u.place = document.getElementById("edPlace")?.value.trim() || u.place || "";
  write(K_USER, u); syncUserToDirectory(u); renderProfile(); toast("প্রোফাইল ও লোকেশন সেভ হয়েছে।");
}

function createPost() {
  if (cfg().postsEnabled === false) return toast("পোস্ট এখন বন্ধ।");
  const caption = document.getElementById("postText").value.trim(); if (!caption && !photoUrl && !videoUrl && !selectedMusic) return toast("ক্যাপশন বা মিডিয়া দিন।");
  const u = user(); if (photoUrl) u.counts.photos += 1; if (videoUrl) u.counts.reels += 1; if (caption || (!photoUrl && !videoUrl)) u.counts.posts += 1; write(K_USER, u);
  const posts = read(K_POSTS, []);
  posts.unshift({ id: Date.now(), author: `${u.firstName} ${u.lastName}`.trim(), caption, photo: photoUrl, video: videoUrl, music: selectedMusic, views: videoUrl ? 1 : 0, likes: 0, liked: false, shares: 0, comments: [], time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
  write(K_POSTS, posts.slice(0, 40)); if (typeof pushFriendNotif === "function") pushFriendNotif(`${u.firstName} নতুন পোস্ট/রিল দিয়েছেন।`);
  document.getElementById("postText").value = ""; document.getElementById("photoInput").value = ""; document.getElementById("videoInput").value = "";
  photoUrl = ""; videoUrl = ""; selectedMusic = null; document.getElementById("pickedMusicBadge").textContent = "মিউজিক: নেই";
  syncPlatform(); renderFeed(); renderProfile(); toast("প্রকাশিত হয়েছে।");
}

function countVideoView(postId) { const posts = read(K_POSTS, []), item = posts.find((p) => p.id === postId); if (!item) return; item.views = (Number(item.views) || 0) + 1; write(K_POSTS, posts); const el = document.getElementById(`views-${postId}`); if (el) el.textContent = `👁️ ${item.views} views`; }

function renderFeed() {
  const dict = typeof getDict === "function" ? getDict(user().lang) : {}, savedIds = user().savedIds || [];
  document.getElementById("feedList").innerHTML = read(K_POSTS, []).map((p) => {
    const cmts = Array.isArray(p.comments) ? p.comments : [], isSaved = savedIds.includes(p.id);
    return `<div class="card" id="post-${p.id}"><div class="row" style="justify-content:space-between;"><strong>${esc(p.author)}</strong><span class="mut">${esc(p.time)} ${p.video ? `• <span id="views-${p.id}">👁️ ${Number(p.views) || 0} views</span>` : ""}</span></div>${p.caption ? `<p style="margin-top:6px;">${esc(p.caption)}</p>` : ""}${p.photo ? `<img src="${p.photo}" style="width:100%;border-radius:10px;margin-top:8px;" />` : ""}${p.video ? `<video src="${p.video}" controls preload="metadata" onplay="countVideoView(${p.id})"></video>` : ""}${p.music ? `<div class="mut" style="margin-top:6px;">🎵 ${esc(p.music.title)}</div><audio src="${p.music.url}" controls preload="none"></audio>` : ""}<div class="eng-bar"><button type="button" class="eng-btn ${p.liked ? "active" : ""}" onclick="togglePostLike(${p.id})">👍 ${esc(dict.likeTxt || "Like")} (${Number(p.likes) || 0})</button><button type="button" class="eng-btn" onclick="document.getElementById('cmt-inp-${p.id}')?.focus()">💬 ${esc(dict.commentTxt || "Comment")} (${cmts.length})</button><button type="button" class="eng-btn" onclick="sharePost(${p.id})">↗️ ${esc(dict.shareTxt || "Share")} (${Number(p.shares) || 0})</button><button type="button" class="eng-btn ${isSaved ? "active" : ""}" onclick="toggleSavePost(${p.id})">🔖 ${esc(dict.saveTxt || "Save")}</button></div><div class="cmt-box">${cmts.map((c) => `<div class="cmt-line"><strong>${esc(c.by)}:</strong> ${esc(c.text)}</div>`).join("")}<div class="row" style="margin-top:6px;"><input id="cmt-inp-${p.id}" type="text" placeholder="${esc(dict.commentTxt || "Comment")}..." style="flex:1;margin-top:0;" onkeydown="if(event.key==='Enter') addPostComment(${p.id})" /><button type="button" class="btn btn-s" onclick="addPostComment(${p.id})">Post</button></div></div></div>`;
  }).join("");
}

function openStoryModal() { if (cfg().storiesEnabled === false) return toast("স্টোরি বন্ধ।"); document.getElementById("storyCaptionInp").value = ""; document.getElementById("storyPhotoInp").value = ""; document.getElementById("storyModal").classList.remove("hidden"); }
function submitStory() {
  const cap = document.getElementById("storyCaptionInp").value.trim(), file = document.getElementById("storyPhotoInp").files?.[0]; if (!cap && !file) return toast("ক্যাপশন বা ছবি দিন।");
  const u = user(), stories = read(K_STORIES, []);
  const saveIt = (imgData) => { stories.unshift({ author: u.firstName, caption: cap.slice(0, 60), photo: imgData || "", likes: 0, shares: 0, saved: false, comments: [] }); write(K_STORIES, stories.slice(0, 15)); if (typeof pushFriendNotif === "function") pushFriendNotif(`${u.firstName} নতুন Story দিয়েছেন।`); closeModal("storyModal"); renderStories(); toast("Story প্রকাশিত হয়েছে।"); };
  if (file) { const r = new FileReader(); r.onload = () => saveIt(String(r.result || "")); r.readAsDataURL(file); } else saveIt("");
}

function renderStories() {
  const stories = read(K_STORIES, []), dict = typeof getDict === "function" ? getDict(user().lang) : {};
  document.getElementById("storyList").innerHTML = (stories.length ? stories : [{ author: "Kinetix", caption: "Welcome", photo: "" }]).map((x) => `<div class="story-card" style="${x.photo ? `background-image:url('${x.photo}');background-size:cover;background-position:center;` : ""}"><strong>${esc(x.author)}</strong><span>${esc(x.caption || x.text || "")}</span></div>`).join("");
  const act = document.getElementById("storyActionBar"); if (!act) return; if (!stories.length) { act.innerHTML = ""; return; }
  const top = stories[0], cmts = Array.isArray(top.comments) ? top.comments : [];
  act.innerHTML = `<div class="eng-bar"><button type="button" class="eng-btn" onclick="toggleStoryLike()">👍 ${esc(dict.likeTxt || "Like")} (${Number(top.likes) || 0})</button><button type="button" class="eng-btn" onclick="document.getElementById('storyCmtInp')?.focus()">💬 ${esc(dict.commentTxt || "Comment")} (${cmts.length})</button><button type="button" class="eng-btn" onclick="shareStory()">↗️ ${esc(dict.shareTxt || "Share")} (${Number(top.shares) || 0})</button><button type="button" class="eng-btn ${top.saved ? "active" : ""}" onclick="saveStoryItem()">🔖 ${esc(dict.saveTxt || "Save")}</button></div><div class="cmt-box">${cmts.map((c) => `<div class="cmt-line"><strong>${esc(c.by)}:</strong> ${esc(c.text)}</div>`).join("")}<div class="row" style="margin-top:6px;"><input id="storyCmtInp" type="text" placeholder="Story ${esc(dict.commentTxt || "Comment")}..." style="flex:1;margin-top:0;" onkeydown="if(event.key==='Enter') addStoryComment()" /><button type="button" class="btn btn-s" onclick="addStoryComment()">Send</button></div></div>`;
}

function openAuthEntry() { const accs = read(K_ACCS, []); document.getElementById("savedAccBox").innerHTML = accs.length ? accs.map((a, i) => `<div class="item"><div><strong>${esc(a.firstName)} ${esc(a.lastName)}</strong><div class="mut">${esc(a.handle)}</div></div><button type="button" class="btn btn-s" onclick="switchSavedAcc(${i})">Quick Switch</button></div>`).join("") : ""; showStep("entry"); document.getElementById("authModal").classList.remove("hidden"); }
function showStep(s) { ["entry", "login", "name", "birth", "gender", "contact", "password", "face"].forEach((k) => document.getElementById(`step-${k}`)?.classList.toggle("hidden", k !== s)); document.getElementById("authStepTitle").textContent = `Step: ${s.toUpperCase()}`; }

async function goStep(s) {
  if (s === "birth" && !document.getElementById("regFirst").value.trim()) return toast("প্রথম নাম দিন।");
  if (s === "password" && !document.getElementById("regContact").value.trim()) return toast("Gmail বা মোবাইল দিন।");
  if (s === "face") { if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(document.getElementById("regPass").value)) return toast("শক্তিশালী পাসওয়ার্ড দিন (8+ chars, A-z, 0-9)।"); faceCaptured = false; document.getElementById("faceConsentCb").checked = false; showStep("face"); await autoStartCam(); return; }
  showStep(s);
}

function loginExistingUser() { const idVal = document.getElementById("loginIdInp").value.trim().toLowerCase(), passVal = document.getElementById("loginPassInp").value; const matched = read(K_ACCS, []).find((a) => (String(a.contact || "").toLowerCase() === idVal || String(a.handle || "").toLowerCase() === i