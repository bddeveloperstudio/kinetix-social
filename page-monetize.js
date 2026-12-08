function totalViewsCount() {
  return read(K_POSTS, []).reduce((sum, p) => sum + (Number(p.views) || 0), 0);
}

function computeCreatorUsd(views) {
  const c = cfg(), grossUsd = (Number(views) || 0) * 0.002;
  const share = Math.max(0, Math.min(80, Number(c.creatorSharePct) || 40)) / 100;
  return Number((grossUsd * share).toFixed(2));
}

function saveProfilePage() {
  const u = user();
  if (u.profilePage) return toast("প্রতি প্রোফাইলে ১টির বেশি পেজ খোলা যাবে না।");
  const name = document.getElementById("pageNameInp").value.trim();
  if (!name) return toast("পেজের নাম দিন।");
  u.profilePage = {
    name,
    cat: document.getElementById("pageCatInp").value.trim() || "Creator",
    about: document.getElementById("pageAboutInp").value.trim(),
    followers: 120
  };
  write(K_USER, u);
  if (typeof syncUserToDirectory === "function") syncUserToDirectory(u);
  document.getElementById("pageNameInp").value = "";
  document.getElementById("pageCatInp").value = "";
  document.getElementById("pageAboutInp").value = "";
  renderProfilePageBox();
  toast("পেজ তৈরি হয়েছে!");
}

function deleteProfilePage() {
  const u = user();
  u.profilePage = null;
  write(K_USER, u);
  if (typeof syncUserToDirectory === "function") syncUserToDirectory(u);
  renderProfilePageBox();
  toast("পেজ ডিলিট হয়েছে।");
}

function renderProfilePageBox() {
  const u = user(), dict = typeof getDict === "function" ? getDict(u.lang) : {};
  const disp = document.getElementById("pageCardDisplay"), form = document.getElementById("pageCreateForm");
  if (!disp || !form) return;
  if (!u.profilePage) {
    form.classList.remove("hidden");
    disp.innerHTML = `<div class="mut">${esc(dict.noPageYet || "No page yet")}</div>`;
    renderMonetizationSection();
    return;
  }
  form.classList.add("hidden");
  disp.innerHTML = `
    <div><strong>📄 ${esc(u.profilePage.name)}</strong> <span class="mut">(${esc(u.profilePage.cat)} • ${Number(u.profilePage.followers) || 120} Followers)</span></div>
    ${u.profilePage.about ? `<div class="mut" style="margin-top:4px;">${esc(u.profilePage.about)}</div>` : ""}
    <div class="row" style="margin-top:8px;"><button type="button" class="btn btn-d" onclick="deleteProfilePage()">Delete Page</button></div>
  `;
  renderMonetizationSection();
}

function renderMonetizationSection() {
  const u = user(), c = cfg(), box = document.getElementById("monetizationBox");
  if (!box) return;
  if (!u.profilePage) { box.classList.add("hidden"); return; }
  box.classList.remove("hidden");

  const followers = Number(u.profilePage.followers) || 120;
  const postsCnt = (u.counts.posts || 0) + (u.counts.reels || 0);
  const viewsCnt = totalViewsCount();
  const doneF = followers >= (Number(c.reqFollowers) || 1000);
  const doneP = postsCnt >= (Number(c.reqPosts) || 5);
  const doneV = viewsCnt >= (Number(c.reqViews) || 5000);

  document.getElementById("taskSummaryText").textContent =
    `টাস্ক: Followers ${followers}/${c.reqFollowers} (${doneF ? "✓" : "…"}) • Posts/Reels ${postsCnt}/${c.reqPosts} (${doneP ? "✓" : "…"}) • Views ${viewsCnt}/${c.reqViews} (${doneV ? "✓" : "…"})`;

  const bal = computeCreatorUsd(viewsCnt);
  document.getElementById("pageBalanceUsd").textContent = `$${bal.toFixed(2)}`;
  document.getElementById("pageMinPayoutUsd").textContent = `$${Number(c.minPayoutUsd || 50).toFixed(2)}`;
  document.getElementById("pageShareRateText").textContent = `${c.creatorSharePct}%`;
  document.getElementById("bankRefInp").value = u.bankRef || "";
  document.getElementById("payoutStatusText").textContent = u.lastPayoutReq ? `সর্বশেষ রিকোয়েস্ট: ${u.lastPayoutReq}` : "";
}

function saveBankPayoutRef() {
  const ref = document.getElementById("bankRefInp").value.trim();
  if (!ref) return toast("ব্যাংক তথ্য দিন।");
  const u = user(); u.bankRef = ref; write(K_USER, u);
  toast("ব্যাংক তথ্য সেভ হয়েছে।");
}

function requestUsdPayout() {
  const u = user(), c = cfg();
  if (!u.profilePage) return toast("আগে ১টি পেজ তৈরি করুন।");
  const followers = Number(u.profilePage.followers) || 120;
  const postsCnt = (u.counts.posts || 0) + (u.counts.reels || 0);
  const viewsCnt = totalViewsCount();
  if (followers < c.reqFollowers || postsCnt < c.reqPosts || viewsCnt < c.reqViews) {
    return toast("আগে মনিটাইজেশনের সব টাস্ক পূরণ করুন।");
  }
  const bal = computeCreatorUsd(viewsCnt), minUsd = Number(c.minPayoutUsd) || 50;
  if (bal < minUsd) return toast(`মিনিমাম পে-আউট $${minUsd.toFixed(2)} প্রয়োজন।`);
  if (!u.bankRef) return toast("আগে ব্যাংক তথ্য সেভ করুন।");
  u.lastPayoutReq = `$${bal.toFixed(2)} via ${c.gatewayProvider} (${new Date().toLocaleDateString()})`;
  write(K_USER, u);
  renderMonetizationSection();
  toast("USD ব্যাংক পে-আউট রিকোয়েস্ট জমা হয়েছে।");
}