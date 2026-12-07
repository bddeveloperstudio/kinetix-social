const DIRECTORY = [
  { id: "zakir-hossain", name: "Zakir Hussain", handle: "@zakir", link: "#id/zakir", online: true },
  { id: "riyaz-ali", name: "Riyaz Ali", handle: "@riyaz", link: "#id/riyaz", online: true },
  { id: "sabia-tasnim", name: "Sabia Tasnim", handle: "@sabia", link: "#id/sabia", online: true },
  { id: "rocky-islam", name: "Rocky Islam", handle: "@rocky", link: "#id/rocky", online: false }
];

const MUSIC_TRACKS = [
  { id: "m1", title: "Calm Lo-Fi", artist: "Kinetix Audio", url: "https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=lofi-study-112191.mp3" },
  { id: "m2", title: "Soft Piano", artist: "Studio Free", url: "https://cdn.pixabay.com/download/audio/2022/10/25/audio_946b0939c8.mp3?filename=ambient-piano-124455.mp3" },
  { id: "m3", title: "Upbeat Beat", artist: "Royalty Free", url: "https://cdn.pixabay.com/download/audio/2023/03/28/audio_27034f5623.mp3?filename=upbeat-corporate-143681.mp3" }
];

let activeFriend = DIRECTORY[1];

function runGlobalSearch() {
  const q = document.getElementById("globalSearchInp").value.trim().toLowerCase();
  const box = document.getElementById("globalSearchRes");
  if (!q) return (box.innerHTML = "");
  const hits = DIRECTORY.filter((d) => d.name.toLowerCase().includes(q) || d.handle.toLowerCase().includes(q) || d.link.toLowerCase().includes(q));
  box.innerHTML = hits.length
    ? hits.map((d) => `<div class="item"><div><strong>${esc(d.name)}</strong><div class="mut">${esc(d.handle)} • ${esc(d.link)}</div></div><button type="button" class="btn btn-s" onclick="openChatWith('${esc(d.id)}')">Message</button></div>`).join("")
    : `<div class="mut" style="margin-top:6px;">কোনো আইডি পাওয়া যায়নি।</div>`;
}

function renderFriends() {
  document.getElementById("friendsList").innerHTML = DIRECTORY.slice(1).map((f) => `
    <div class="item">
      <div><strong>${esc(f.name)}</strong><div class="mut">${f.online ? "Online" : "Offline"} • ${esc(f.link)}</div></div>
      <div class="row">
        <button type="button" class="btn btn-p" onclick="toast('${esc(f.name)} Connected')">Add</button>
        <button type="button" class="btn btn-s" onclick="openChatWith('${esc(f.id)}')">Chat</button>
      </div>
    </div>
  `).join("");
}

function renderFriendBar() {
  const q = (document.getElementById("chatSearchInp")?.value || "").trim().toLowerCase();
  const list = DIRECTORY.slice(1).filter((f) => !q || f.name.toLowerCase().includes(q) || f.link.toLowerCase().includes(q));
  document.getElementById("friendBar").innerHTML = list.map((f) => `
    <button type="button" class="btn btn-s" onclick="openChatWith('${esc(f.id)}')">${esc(f.name)}</button>
  `).join("");
  renderChatBox();
}

function openChatWith(id) {
  const found = DIRECTORY.find((x) => x.id === id);
  if (found) activeFriend = found;
  switchTab("chat");
  renderFriendBar();
}

function sendMsg() {
  const inp = document.getElementById("chatInput"), txt = inp.value.trim();
  if (!txt) return;
  const all = read(K_CHATS, {}), key = activeFriend.id;
  all[key] = all[key] || [];
  all[key].push({ who: user().firstName || "Me", txt });
  write(K_CHATS, all);
  inp.value = "";
  renderChatBox();
}

function renderChatBox() {
  const box = document.getElementById("chatBox"); if (!box) return;
  const msgs = (read(K_CHATS, {})[activeFriend.id]) || [];
  box.innerHTML = `<div class="mut">Chatting with: <strong>${esc(activeFriend.name)}</strong></div>` +
    msgs.map((m) => `<div class="item"><span><strong>${esc(m.who)}:</strong> ${esc(m.txt)}</span></div>`).join("");
}

function pushFriendNotif(text) {
  const n = read(K_NOTIFS, []);
  n.unshift({ text, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) });
  write(K_NOTIFS, n.slice(0, 30));
  renderNotifs();
}

function renderNotifs() {
  const box = document.getElementById("notifList"); if (!box) return;
  const n = read(K_NOTIFS, []);
  box.innerHTML = n.length
    ? n.map((x) => `<div class="item"><span>${esc(x.text)}</span><span class="mut">${esc(x.time)}</span></div>`).join("")
    : `<div class="mut">নতুন কোনো নোটিফিকেশন নেই।</div>`;
}

function openMusicPicker() {
  document.getElementById("musicModal").classList.remove("hidden");
  renderMusicList();
}

function renderMusicList() {
  const q = (document.getElementById("musicSearchInp")?.value || "").trim().toLowerCase();
  const list = MUSIC_TRACKS.filter((m) => !q || m.title.toLowerCase().includes(q) || m.artist.toLowerCase().includes(q));
  document.getElementById("musicList").innerHTML = list.map((m) => `
    <div class="item">
      <div><strong>${esc(m.title)}</strong><div class="mut">${esc(m.artist)}</div></div>
      <div class="row">
        <button type="button" class="btn btn-s" onclick="playPreview('${esc(m.url)}')">▶</button>
        <button type="button" class="btn btn-p" onclick="chooseMusic('${esc(m.id)}')">Use</button>
      </div>
    </div>
  `).join("");
}

function playPreview(url) {
  audioPreview.src = url;
  audioPreview.play().catch(() => toast("প্লে করা যায়নি।"));
}

function chooseMusic(id) {
  const m = MUSIC_TRACKS.find((x) => x.id === id);
  if (!m) return;
  selectedMusic = m;
  audioPreview.pause();
  document.getElementById("pickedMusicBadge").textContent = `মিউজিক: ${m.title} (${m.artist})`;
  closeModal("musicModal");
  toast(`${m.title} যুক্ত হয়েছে।`);
}