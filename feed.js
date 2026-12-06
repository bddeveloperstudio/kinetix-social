const FEED_STORAGE_KEY = "kinetix_feed_v1";
const FORTY_EIGHT_HOURS = 48 * 60 * 60 * 1000;

function getCompanyAdConfig() {
  return {
    brand: "BD developer studio.com",
    title: "Kinetix Social — Fast & Moderated Network",
    description: "শুধু লেখা ও ছবি পোস্ট, নিরাপদ চ্যাট এবং স্মার্ট কন্ট্রোলের জন্য তৈরি আধুনিক ওয়েব প্ল্যাটফর্ম।",
    everyNPosts: 2
  };
}

function getDefaultPosts() {
  return [
    {
      id: "post_init_1",
      author: "BD developer studio.com",
      text: "স্বাগতম Kinetix Social-এ! এখানে শুধু লেখা ও ছবি পোস্ট করা যায় এবং কমিউনিটির নিয়ম কঠোরভাবে মানা হয়।",
      imageUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=70",
      createdAt: Date.now() - 3600000
    }
  ];
}

function loadFeedPosts() {
  try {
    const raw = localStorage.getItem(FEED_STORAGE_KEY);
    if (!raw) return getDefaultPosts();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : getDefaultPosts();
  } catch {
    return getDefaultPosts();
  }
}

function saveFeedPosts(posts) {
  localStorage.setItem(FEED_STORAGE_KEY, JSON.stringify(posts));
}

function publishFeedPost() {
  if (isLockdownActive()) return;
  if (!getActiveSession()) {
    openAuthModal();
    return;
  }
  if (isUserBanned24h()) {
    showToast("২৪ ঘণ্টার ব্লক চলাকালীন নতুন পোস্ট করা যাবে না।");
    return;
  }

  const textEl = document.getElementById("postComposerText");
  const imgEl = document.getElementById("postComposerImage");
  const rawText = String(textEl?.value ?? "").trim();
  const safeImg = sanitizeImageUrl(imgEl?.value ?? "");

  if (!rawText && !safeImg) {
    showToast("পোস্টে কিছু লিখুন অথবা বৈধ https:// ছবির লিংক দিন।");
    return;
  }

  if (rawText && hasViolationTerm(rawText)) {
    triggerUserBan24h();
    return;
  }

  const session = getActiveSession();
  const posts = loadFeedPosts();
  posts.unshift({
    id: "post_" + Date.now(),
    author: session.name,
    text: rawText,
    imageUrl: safeImg,
    createdAt: Date.now()
  });

  saveFeedPosts(posts);
  if (textEl) textEl.value = "";
  if (imgEl) imgEl.value = "";
  renderFeedStream();
  showToast("পোস্ট প্রকাশিত হয়েছে।");
}

function renderCompanyAdCard(adConfig) {
  return `
    <article class="card">
      <div class="pill-badge">Sponsored • ${escapeHtmlSafe(adConfig.brand)}</div>
      <h4 style="margin-top:8px;">${escapeHtmlSafe(adConfig.title)}</h4>
      <p class="muted-text" style="margin-top:4px;">${escapeHtmlSafe(adConfig.description)}</p>
    </article>
  `;
}

function renderFeedStream() {
  const container = document.getElementById("feedStream");
  if (!container) return;

  const posts = loadFeedPosts();
  const adConfig = getCompanyAdConfig();
  let html = "";

  posts.forEach((post, idx) => {
    const safeAuthor = escapeHtmlSafe(post.author);
    const safeText = escapeHtmlSafe(post.text);
    const safeImg = sanitizeImageUrl(post.imageUrl);

    html += `
      <article class="card">
        <strong>${safeAuthor}</strong>
        <div class="tiny-note">Text & Image Only</div>
        ${safeText ? `<p class="prose-text">${safeText}</p>` : ""}
        ${safeImg ? `<img src="${safeImg}" alt="Post image" style="width:100%; max-height:300px; object-fit:cover; border-radius:12px; margin-top:10px;" />` : ""}
      </article>
    `;

    if ((idx + 1) % adConfig.everyNPosts === 0) {
      html += renderCompanyAdCard(adConfig);
    }
  });

  container.innerHTML = html;
}