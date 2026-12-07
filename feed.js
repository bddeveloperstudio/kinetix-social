const LOCAL_POSTS_KEY = "kinetix_local_posts_v1";
const MAX_VIDEO_SECONDS = 10 * 60; // 10 minutes limit (600 seconds)

let pendingVideoObjectUrl = "";
let pendingVideoDurationSec = 0;

function handleVideoFileSelect(input) {
  const badge = document.getElementById("videoMetaBadge");
  const file = input?.files?.[0];

  if (pendingVideoObjectUrl) {
    URL.revokeObjectURL(pendingVideoObjectUrl);
    pendingVideoObjectUrl = "";
  }
  pendingVideoDurationSec = 0;

  if (!file) {
    if (badge) badge.textContent = "কোনো ভিডিও নির্বাচিত নেই";
    return;
  }

  const tempUrl = URL.createObjectURL(file);
  const probeVideo = document.createElement("video");
  probeVideo.preload = "metadata";
  probeVideo.src = tempUrl;

  probeVideo.onloadedmetadata = () => {
    const duration = Number(probeVideo.duration || 0);
    if (duration > MAX_VIDEO_SECONDS) {
      URL.revokeObjectURL(tempUrl);
      input.value = "";
      if (badge) badge.textContent = "১০ মিনিটের বেশি ভিডিও অনুমোদিত নয়!";
      showSocialToast("ভিডিওর সময়সীমা সর্বোচ্চ ১০ মিনিট হতে হবে।");
      return;
    }

    pendingVideoObjectUrl = tempUrl;
    pendingVideoDurationSec = Math.round(duration);
    const mins = Math.floor(pendingVideoDurationSec / 60);
    const secs = String(pendingVideoDurationSec % 60).padStart(2, "0");
    if (badge) badge.textContent = `নির্বাচিত: ${file.name} (${mins}:${secs})`;
  };

  probeVideo.onerror = () => {
    URL.revokeObjectURL(tempUrl);
    input.value = "";
    if (badge) badge.textContent = "ভিডিও ফাইলটি পড়া যায়নি";
  };
}

function publishUserPost() {
  const textEl = document.getElementById("postTextInput");
  const urlEl = document.getElementById("postVideoUrlInput");
  const fileEl = document.getElementById("postVideoFileInput");
  const badge = document.getElementById("videoMetaBadge");

  const text = String(textEl?.value ?? "").trim();
  const manualUrl = String(urlEl?.value ?? "").trim();

  if (manualUrl && !/^https?:\/\//i.test(manualUrl)) {
    showSocialToast("সঠিক https:// ভিডিও লিংক দিন।");
    return;
  }

  const videoSrc = pendingVideoObjectUrl || manualUrl;
  if (!text && !videoSrc) {
    showSocialToast("পোস্ট করার জন্য কিছু লিখুন বা ভিডিও দিন।");
    return;
  }

  const prefs = getUserPrefs();
  const post = {
    id: String(Date.now()),
    author: prefs.name || "Member",
    text,
    videoUrl: manualUrl,
    sessionVideoUrl: pendingVideoObjectUrl,
    durationSec: pendingVideoDurationSec,
    createdAt: Date.now()
  };

  const posts = readStore(LOCAL_POSTS_KEY, []);
  posts.unshift({
    id: post.id,
    author: post.author,
    text: post.text,
    videoUrl: post.videoUrl,
    durationSec: post.durationSec,
    createdAt: post.createdAt
  });
  writeStore(LOCAL_POSTS_KEY, posts.slice(0, 40));

  prependPostToDOM(post);

  if (textEl) textEl.value = "";
  if (urlEl) urlEl.value = "";
  if (fileEl) fileEl.value = "";
  if (badge) badge.textContent = "কোনো ভিডিও নির্বাচিত নেই";
  pendingVideoObjectUrl = "";
  pendingVideoDurationSec = 0;

  showSocialToast("পোস্ট প্রকাশিত হয়েছে।");
}

function prependPostToDOM(post) {
  const feed = document.getElementById("socialFeedList");
  if (!feed) return;

  const card = document.createElement("article");
  card.className = "feed-card";

  const header = document.createElement("div");
  header.className = "feed-header";

  const author = document.createElement("span");
  author.className = "feed-author";
  author.textContent = post.author || "Member";

  const time = document.createElement("span");
  time.className = "feed-time";
  time.textContent = new Date(post.createdAt || Date.now()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  header.append(author, time);
  card.appendChild(header);

  if (post.text) {
    const p = document.createElement("p");
    p.className = "feed-text";
    p.textContent = post.text;
    card.appendChild(p);
  }

  const src = post.sessionVideoUrl || post.videoUrl;
  if (src) {
    const video = document.createElement("video");
    video.className = "feed-video";
    video.controls = true;
    video.preload = "metadata";
    video.src = src;

    video.onloadedmetadata = () => {
      if (video.duration > MAX_VIDEO_SECONDS) {
        video.remove();
        showSocialToast("১০ মিনিটের বেশি দীর্ঘ ভিডিও প্লে করা হবে না।");
      }
    };

    card.appendChild(video);
  }

  feed.prepend(card);
}

function renderSavedPosts() {
  const feed = document.getElementById("socialFeedList");
  if (!feed) return;
  feed.innerHTML = "";
  const posts = readStore(LOCAL_POSTS_KEY, []);
  [...posts].reverse().forEach((post) => prependPostToDOM(post));
}

function createQuickStory() {
  const strip = document.getElementById("storyStrip");
  if (!strip) return;
  const prefs = getUserPrefs();
  const label = prompt("আপনার স্টোরির ছোট লেখা দিন:", `${prefs.name}'s Story`);
  if (!label || !label.trim()) return;

  const card = document.createElement("div");
  card.className = "story-card";

  const badge = document.createElement("div");
  badge.className = "story-badge";
  badge.textContent = (prefs.name || "U").charAt(0).toUpperCase();

  const text = document.createElement("span");
  text.textContent = label.trim().slice(0, 28);

  card.append(badge, text);
  strip.insertBefore(card, strip.children[1] || null);
  showSocialToast("নতুন স্টোরি যোগ হয়েছে।");
}