const K_CFG = "kinetix_platform_config_v1", K_USER = "kinetix_active_user_v1", K_ACCS = "kinetix_saved_accounts_v1", K_DIR = "kinetix_users_directory_v1";
const K_POSTS = "kinetix_posts_v1", K_STORIES = "kinetix_stories_v1", K_CHATS = "kinetix_chats_v1", K_NOTIFS = "kinetix_notifs_v1";

let photoUrl = "", videoUrl = "", selectedMusic = null, callStream = null, audioPreview = new Audio();
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const $ = (id) => document.getElementById(id);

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
    id: "zakir-hossain", firstName: "Zakir", lastName: "Hossain", handle: "@zakir", contact: "", password: "", gender: "male",
    verified: true, avatarImg: "", coverImg: "", bio: "Web & Python builder", theme: "dark", lang: "bn",
    country: "Bangladesh", place: "Saidpur", loc: "", profilePage: null, bankRef: "", lastPayoutReq: "", savedIds: [],
    counts: { photos: 0, posts: 0, reels: 0 }, ...read(K_USER, {})
  };
}

function syncUserToDirectory(u = user()) {
  const dir = read(K_DIR, []), name = `${u.firstName} ${u.lastName}`.trim() || "User";
  write(K_DIR, [{ id: u.id, name, handle: u.handle, country: u.country || "Bangladesh", place: u.place || "Saidpur", hasPage: Boolean(u.profilePage), updatedAt: new Date().toLocaleDateString() }, ...dir.filter((x) => x.id !== u.id)].slice(0, 200));
}

function populateLangAndCountrySelects() {
  const u = user(), lSel = $("langSelect"), cSel = $("countrySelect");
  if (lSel && typeof ALL_LANGUAGES !== "undefined") { lSel.innerHTML = ALL_LANGUAGES.map((l) => `<option value="${l.code}">${l.label}</option>`).join(""); lSel.value = u.lang || "bn"; }
  if (cSel && typeof ALL_COUNTRIES !== "undefined") { cSel.innerHTML = ALL_COUNTRIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join(""); cSel.value = u.country || "Bangladesh"; renderCountryPlacesStrip(cSel.value, u.place || ""); }
}

function renderCountryPlacesStrip(countryName, activePlace = "") {
  const strip = $("countryPlacesStrip"); if (!strip || typeof getPlacesForCountry !== "function") return;
  strip.innerHTML = getPlacesForCountry(countryName).map((pl) => `<button type="button" class="place-chip ${pl.toLowerCase() === String(activePlace).toLowerCase() ? "active" : ""}" onclick="pickCountryPlace('${esc(pl)}')">${esc(pl)}</button>`).join("");
}

function onCountryChanged(countryName) {
  const u = user(); u.country = countryName;
  const places = typeof getPlacesForCountry === "function" ? getPlacesForCountry(countryName) : [];
  if (!places.map((x) => x.toLowerCase()).includes(String(u.place || "").toLowerCase())) u.place = places[0] || "";
  if ($("edPlace")) $("edPlace").value = u.place;
  write(K_USER, u); syncUserToDirectory(u); renderCountryPlacesStrip(countryName, u.place);
}

function pickCountryPlace(placeName) {
  const u = user(); u.place = placeName;
  if ($("edPlace")) $("edPlace").value = placeName;
  write(K_USER, u); syncUserToDirectory(u); renderCountryPlacesStrip(u.country || "Bangladesh", placeName);
}

function applyLanguage(langCode) {
  const code = langCode || "bn", dict = typeof getDict === "function" ? getDict(code) : {};
  document.documentElement.setAttribute("lang", code); document.documentElement.setAttribute("dir", code === "ar" ? "rtl" : "ltr");
  if ($("langSelect")) $("langSelect").value = code;
  document.querySelectorAll("[data-i18n]").forEach((el) => { const k = el.getAttribute("data-i18n"); if (dict[k]) el.textContent = dict[k]; });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => { const k = el.getAttribute("data-i18n-ph"); if (dict[k]) el.setAttribute("placeholder", dict[k]); });
  if (typeof renderProfilePageBox === "function") renderProfilePageBox();
  renderStories(); renderFeed();
}

function setLang(l) { const u = user(); u.lang = l || "bn"; write(K_USER, u); applyLanguage(u.lang); toast(`Language: ${u.lang.toUpperCase()}`); }

function engButtonsHtml(dict, liked, likes, cmtsLen, shares, saved, onLike, onCmt, onShare, onSave) {
  return `<div class="eng-bar">
    <button type="button" class="eng-btn ${liked ? "active" : ""}" onclick="${onLike}">👍 ${esc(dict.likeTxt || "Like")} (${likes})</button>
    <button type="button" class="eng-btn" onclick="${onCmt}">💬 ${esc(dict.commentTxt || "Comment")} (${cmtsLen})</button>
    <button type="button" class="eng-btn" onclick="${onShare}">↗️ ${esc(dict.shareTxt || "Share")} (${shares})</button>
    <button type="button" class="eng-btn ${saved ? "active" : ""}" onclick="${onSave}">🔖 ${esc(dict.saveTxt || "Save")}</button>
  </div>`;
}

function togglePostLike(id) { const p = read(K_POSTS, []), x = p.find((i) => i.id === id); if (!x) return; x.liked = !x.liked; x.likes = Math.max(0, (Number(x.likes) || 0) + (x.liked ? 1 : -1)); write(K_POSTS, p); renderFeed(); }
function addPostComment(id) { const inp = $(`cmt-inp-${id}`), t = inp?.value.trim(); if (!t) return toast("কমেন্ট লিখুন।"); const p = read(K_POSTS, []), x = p.find((i) => i.id === id); if (!x) return; x.comments = x.comments || []; x.comments.push({ by: user().firstName || "User", text: t }); write(K_POSTS, p); renderFeed(); }
function sharePost(id) { const p = read(K_POSTS, []), x = p.find((i) => i.id === id); if (!x) return; x.shares = (Number(x.shares) || 0) + 1; write(K_POSTS, p); navigator.clipboard?.writeText(`${location.href.split("#")[0]}#post-${id}`).catch(() => {}); renderFeed(); toast("শেয়ার লিংক কপি হয়েছে!"); }
function toggleSavePost(id) { const u = user(); u.savedIds = u.savedIds || []; const i = u.savedIds.indexOf(id); if (i >= 0) { u.savedIds.splice(i, 1); toast("Saved থেকে সরানো হয়েছে।"); } else { u.savedIds.push(id); toast("Saved তালিকায় যুক্ত হয়েছে।"); } write(K_USER, u); renderFeed(); }

function toggleStoryLike() { const s = read(K_STORIES, []); if (!s.length) return; s[0].likes = (Number(s[0].likes) || 0) + 1; write(K_STORIES, s); renderStories(); }
function addStoryComment() { const t = $("storyCmtInp")?.value.trim(); if (!t) return; const s = read(K_STORIES, []); if (!s.length) return; s[0].comments = s[0].comments || []; s[0].comments.push({ by: user().firstName || "User", text: t }); write(K_STORIES, s); $("storyCmtInp").value = ""; renderStories(); }
function shareStory() { const s = read(K_STORIES, []); if (!s.length) return; s[0].shares = (Number(s[0].shares) || 0) + 1; write(K_STORIES, s); renderStories(); toast("Story শেয়ার হয়েছে!"); }
function saveStoryItem() { const s = read(K_STORIES, []); if (!s.length) return; s[0].saved = !s[0].saved; write(K_STORIES, s); renderStories(); toast(s[0].saved ? "Story Saved!" : "Story Unsaved"); }

function isBlockedUser(u = user()) { const b = (cfg().blockedIds || []).map((x) => String(x).trim().toLowerCase()); return b.includes(String(u.id).toLowerCase()) || b.includes(String(u.handle).toLowerCase()); }

function syncPlatform() {
  const c = cfg(), u = user();
  populateLangAndCountrySelects(); document.documentElement.setAttribute("data-theme", u.theme || "dark"); applyLanguage(u.lang || "bn");
  $("topBrand").textContent = c.companyName; $("brandSub").textContent = c.companyName;
  $("mediaStatus").textContent = c.oneHourVideo ? "সীমা: ১ ঘণ্টা" : "সীমা: ১০ মিনিট";
  $("locBox").classList.toggle("hidden", !c.locationEnabled);
  $("audioCallBtn").classList.toggle("hidden", !c.audioCallEnabled); $("videoCallBtn").classList.toggle("hidden", !c.videoCallEnabled);
  $("postComposerCard").classList.toggle("hidden", c.postsEnabled === false); $("reelUploadLabel").classList.toggle("hidden", c.reelsEnabled === false);
  $("storySectionCard").classList.toggle("hidden", c.storiesEnabled === false); $("createStoryBtn").classList.toggle("hidden", c.storiesEnabled === false);
  $("nav-chat").classList.toggle("hidden", c.messengerEnabled === false);
  const lockEl = $("lockScreen");
  if (c.siteLocked || isBlockedUser(u)) {
    lockEl.classList.remove("hidden");
    $("lockReasonText").textContent = c.siteLocked ? c.lockReason : "আপনার অ্যাকাউন্টটি ব্লক বা ব্যান করা হয়েছে।";
    $("lockEtaText").textContent = c.siteLocked ? c.lockEta : "সাপোর্টে যোগাযোগ করুন।";
    return;
  }
  lockEl.classList.add("hidden"); syncUserToDirectory(u); renderCustomLinks(); renderAdSlots();
}

function pickProfileImage(inp, kind) {
  const f = inp.files?.[0]; if (!f) return; const r = new FileReader();
  r.onload = () => { const u = user(); if (kind === "avatar") u.avatarImg = String(r.result || ""); else u.coverImg = String(r.result || ""); u.counts.photos = (u.counts.photos || 0) + 1; write(K_USER, u); renderProfile(); toast("ছবি যুক্ত হয়েছে।"); };
  r.readAsDataURL(f);
}

function renderProfile() {
  const u = user(), full = `${u.firstName} ${u.lastName}`.trim() || "User", geo = [u.place, u.country].filter(Boolean).join(", ");
  $("menuUserName").textContent = full; $("compAv").textContent = full.charAt(0).toUpperCase();
  const av = $("pfAvatar"); av.innerHTML = u.avatarImg ? `<img src="${u.avatarImg}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />` : ""; if (!u.avatarImg) av.textContent = full.charAt(0).toUpperCase();
  const cov = $("pfCover"); cov.style.backgroundImage = u.coverImg ? `url("${u.coverImg}")` : ""; cov.style.background = u.coverImg ? "center/cover" : "var(--grad)";
  $("pfName").textContent = full; $("pfHandle").textContent = `${u.handle} • ${geo || "Global"} • ${u.verified ? "Face Verified" : "Unverified"}${u.loc ? " • GPS " + u.loc : ""}`;
  $("pfBio").textContent = u.bio || ""; $("cntPhotos").textContent = u.counts.photos || 0; $("cntPosts").textContent = u.counts.posts || 0; $("cntReels").textContent = u.counts.reels || 0;
  $("edFirst").value = u.firstName || ""; $("edLast").value = u.lastName || ""; $("edBio").value = u.bio || ""; $("edPlace").value = u.place || "";
  populateLangAndCountrySelects(); if (typeof renderProfilePageBox === "function") renderProfilePageBox();
}

function saveProfileEdit() {
  const u = user(); u.firstName = $("edFirst").value.trim() || u.firstName; u.lastName = $("edLast").value.trim(); u.bio = $("edBio").value.trim();
  u.country = $("countrySelect")?.value || u.country || "Bangladesh"; u.place = $("edPlace")?.value.trim() || u.place || "";
  write(K_USER, u); syncUserToDirectory(u); renderProfile(); toast("প্রোফাইল ও লোকেশন সেভ হয়েছে।");
}

function createPost() {
  if (cfg().postsEnabled === false) return toast("পোস্ট এখন বন্ধ।");
  const caption = $("postText").value.trim(); if (!caption && !photoUrl && !videoUrl && !selectedMusic) return toast("ক্যাপশন বা মিডিয়া দিন।");
  const u = user(); if (photoUrl) u.counts.photos += 1; if (videoUrl) u.counts.reels += 1; if (caption || (!photoUrl && !videoUrl)) u.counts.posts += 1; write(K_USER, u);
  const posts = read(K_POSTS, []);
  posts.unshift({ id: Date.now(), author: `${u.firstName} ${u.lastName}`.trim(), caption, photo: photoUrl, video: videoUrl, music: selectedMusic, views: videoUrl ? 1 : 0, likes: 0, liked: false, shares: 0, comments: [], time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
  write(K_POSTS, posts.slice(0, 40)); if (typeof pushFriendNotif === "function") pushFriendNotif(`${u.firstName} নতুন পোস্ট/রিল দিয়েছেন।`);
  $("postText").value = ""; $("photoInput").value = ""; $("videoInput").value = ""; photoUrl = ""; videoUrl = ""; selectedMusic = null; $("pickedMusicBadge").textContent = "মিউজিক: নেই";
  syncPlatform(); renderFeed(); renderProfile(); toast("প্রকাশিত হয়েছে।");
}

function countVideoView(id) { const p = read(K_POSTS, []), x = p.find((i) => i.id === id); if (!x) return; x.views = (Number(x.views) || 0) + 1; write(K_POSTS, p); if ($(`views-${id}`)) $(`views-${id}`).textContent = `👁️ ${x.views} views`; }

function renderFeed() {
  const dict = typeof getDict === "function" ? getDict(user().lang) : {}, saved = user().savedIds || [];
  $("feedList").innerHTML = read(K_POSTS, []).map((p) => {
    const cmts = p.comments || [];
    return `<div class="card" id="post-${p.id}"><div class="row" style="justify-content:space-between;"><strong>${esc(p.author)}</strong><span class="mut">${esc(p.time)} ${p.video ? `• <span id="views-${p.id}">👁️ ${Number(p.views) || 0} views</span>` : ""}</span></div>${p.caption ? `<p style="margin-top:6px;">${esc(p.caption)}</p>` : ""}${p.photo ? `<img src="${p.photo}" style="width:100%;border-radius:10px;margin-top:8px;" />` : ""}${p.video ? `<video src="${p.video}" controls preload="metadata" onplay="countVideoView(${p.id})"></video>` : ""}${p.music ? `<div class="mut" style="margin-top:6px;">🎵 ${esc(p.music.title)}</div><audio src="${p.music.url}" controls preload="none"></audio>` : ""}${engButtonsHtml(dict, p.liked, Number(p.likes) || 0, cmts.length, Number(p.shares) || 0, saved.includes(p.id), `togglePostLike(${p.id})`, `document.getElementById('cmt-inp-${p.id}')?.focus()`, `sharePost(${p.id})`, `toggleSavePost(${p.id})`) }<div class="cmt-box">${cmts.map((c) => `<div class="cmt-line"><strong>${esc(c.by)}:</strong> ${esc(c.text)}</div>`).join("")}<div class="row" style="margin-top:6px;"><input id="cmt-inp-${p.id}" type="text" placeholder="${esc(dict.commentTxt || "Comment")}..." style="flex:1;margin-top:0;" onkeydown="if(event.key==='Enter') addPostComment(${p.id})" /><button type="button" class="btn btn-s" onclick="addPostComment(${p.id})">Post</button></div></div></div>`;
  }).join("");
}

function openStoryModal() { if (cfg().storiesEnabled === false) return toast("স্টোরি বন্ধ।"); $("storyCaptionInp").value = ""; $("storyPhotoInp").value = ""; $("storyModal").classList.remove("hidden"); }
function submitStory() {
  const cap = $("storyCaptionInp").value.trim(), f = $("storyPhotoInp").files?.[0]; if (!cap && !f) return toast("ক্যাপশন বা ছবি দিন।");
  const u = user(), s = read(K_STORIES, []), saveIt = (img) => { s.unshift({ author: u.firstName, caption: cap.slice(0, 60), photo: img || "", likes: 0, shares: 0, saved: false, comments: [] }); write(K_STORIES, s.slice(0, 15)); if (typeof pushFriendNotif === "function") pushFriendNotif(`${u.firstName} নতুন Story দিয়েছেন।`); closeModal("storyModal"); renderStories(); toast("Story প্রকাশিত হয়েছে।"); };
  if (f) { const r = new FileReader(); r.onload = () => saveIt(String(r.result || "")); r.readAsDataURL(f); } else saveIt("");
}

function renderStories() {
  const s = read(K_STORIES, []), dict = typeof getDict === "function" ? getDict(user().lang) : {}, act = $("storyActionBar");
  $("storyList").innerHTML = (s.length ? s : [{ author: "Kinetix", caption: "Welcome", photo: "" }]).map((x) => `<div class="story-card" style="${x.photo ? `background-image:url('${x.photo}');background-size:cover;background-position:center;` : ""}"><strong>${esc(x.author)}</strong><span>${esc(x.caption || x.text || "")}</span></div>`).join("");
  if (!act || !s.length) { if (act) act.innerHTML = ""; return; }
  const top = s[0], cmts = top.comments || [];
  act.innerHTML = `${engButtonsHtml(dict, false, Number(top.likes) || 0, cmts.length, Number(top.shares) || 0, Boolean(top.saved), "toggleStoryLike()", "document.getElementById('storyCmtInp')?.focus()", "shareStory()", "saveStoryItem()")}<div class="cmt-box">${cmts.map((c) => `<div class="cmt-line"><strong>${esc(c.by)}:</strong> ${esc(c.text)}</div>`).join("")}<div class="row" style="margin-top:6px;"><input id="storyCmtInp" type="text" placeholder="Story ${esc(dict.commentTxt || "Comment")}..." style="flex:1;margin-top:0;" onkeydown="if(event.key==='Enter') addStoryComment()" /><button type="button" class="btn btn-s" onclick="addStoryComment()">Send</button></div></div>`;
}

async function startCall(mode) {
  const c = cfg(); if (mode === "audio" && !c.audioCallEnabled) return toast("অডিও কল বন্ধ।"); if (mode === "video" && !c.videoCallEnabled) return toast("ভিডিও কল বন্ধ।");
  const target = typeof activeFriend !== "undefined" ? activeFriend.name : "Friend", vid = $("callPreview");
  $("callModal").classList.remove("hidden"); $("callTitle").textContent = `${mode === "video" ? "📹 Video Call" : "📞 Audio Call"} — ${target}`; $("camToggleBtn").classList.toggle("hidden", mode !== "video");
  try { callStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: mode === "video" ? { facingMode: "user" } : false }); if (mode === "video") { vid.srcObject = callStream; vid.classList.remove("hidden"); } else vid.classList.add("hidden"); $("callStatus").textContent = `${target} এর সাথে সংযুক্ত।`; }
  catch { vid.classList.add("hidden"); $("callStatus").textContent = `${target} এর সাথে কল চালু।`; }
}

function toggleMuteCall() { const t = callStream?.getAudioTracks()?.[0]; if (t) { t.enabled = !t.enabled; toast(t.enabled ? "Mic Unmuted" : "Mic Muted"); } }
function toggleCamCall() { const t = callStream?.getVideoTracks()?.[0]; if (t) { t.enabled = !t.enabled; toast(t.enabled ? "Camera On" : "Camera Off"); } }
function endCall() { callStream?.getTracks().forEach((t) => t.stop()); callStream = null; $("callPreview").classList.add("hidden"); $("callModal").classList.add("hidden"); }

function renderCustomLinks() { $("customLinksBox").innerHTML = (cfg().customLinks || []).map((l) => `<a class="m-link" href="${esc(l.url)}" target="_blank" rel="noopener">🔗 ${esc(l.title)}</a>`).join(""); }
function renderAdSlots() { const c = cfg(); paintAd("topAdSlot", c.adTopCode, c.adTopLink); paintAd("feedAdSlot", c.adFeedCode, c.adFeedLink); }
function paintAd(id, code, link) { const el = $(id); if (!code && !link) return el.classList.add("hidden"); el.classList.remove("hidden"); el.innerHTML = (code || "") + (link ? `<div><a href="${esc(link)}" target="_blank" rel="noopener" style="color:var(--acc);">Sponsored Link ↗</a></div>` : ""); }
function toggleMenu(open) { $("sideMenu").classList.toggle("hidden", !open); $("backdrop").classList.toggle("hidden", !open); }
function cycleTheme() { const u = user(); u.theme = u.theme === "dark" ? "light" : "dark"; write(K_USER, u); syncPlatform(); }

function switchTab(name) {
  if (name === "chat" && cfg().messengerEnabled === false) return toast("মেসেঞ্জার এখন বন্ধ।");
  ["feed", "friends", "profile", "chat", "notif"].forEach((t) => { $(`view-${t}`).classList.toggle("hidden", t !== name); $(`nav-${t}`)?.classList.toggle("active", t === name); });
  if (name === "friends" && typeof renderFriends === "function") renderFriends();
  if (name === "profile") renderProfile();
  if (name === "chat" && typeof renderFriendBar === "function") renderFriendBar();
  if (name === "notif" && typeof renderNotifs === "function") renderNotifs();
}

function pickPhoto(inp) { const f = inp.files?.[0]; if (!f) return; if (photoUrl) URL.revokeObjectURL(photoUrl); photoUrl = URL.createObjectURL(f); $("mediaStatus").textContent = `ছবি: ${f.name}`; }
function pickVideo(inp) {
  const f = inp.files?.[0]; if (!f) return; if (videoUrl) URL.revokeObjectURL(videoUrl);
  const url = URL.createObjectURL(f), probe = document.createElement("video"); probe.preload = "metadata"; probe.src = url;
  probe.onloadedmetadata = () => { const lim = cfg().oneHourVideo ? 3600 : 600; if (probe.duration > lim) { URL.revokeObjectURL(url); inp.value = ""; videoUrl = ""; return toast("ভিডিওর দৈর্ঘ্য সীমা ছাড়িয়ে গেছে।"); } videoUrl = url; $("mediaStatus").textContent = `ভিডিও (${Math.round(probe.duration)}s)`; };
}

function 