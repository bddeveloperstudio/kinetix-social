const CHAT_LOCAL_KEY = "kinetix_local_chats_v1";
const CHAT_SERVER_SIM_KEY = "kinetix_server_48h_sim_v1";

// Future module: kept strictly OFF by default; controlled from separate Admin Panel
const VIDEO_CALL_MODULE = {
  enabled: false,
  mode: "OFF_BY_DEFAULT",
  startCall: function () {
    if (!this.enabled) {
      return { ok: false, reason: "Video call is disabled by Admin Panel." };
    }
    return { ok: true, status: "READY_FOR_WEBRTC" };
  }
};

const FRIENDS_DIRECTORY = [
  { id: "friend_1", name: "Arafat", status: "Added Friend" },
  { id: "friend_2", name: "Nadia", status: "Added Friend" },
  { id: "friend_3", name: "Rafi", status: "Added Friend" }
];

let selectedFriendId = FRIENDS_DIRECTORY[0].id;

function readJsonStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJsonStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// Simulates 48h server retention cleanup while keeping local archive intact
function pruneExpiredServerMessages() {
  const serverStore = readJsonStore(CHAT_SERVER_SIM_KEY, {});
  const cutoff = Date.now() - FORTY_EIGHT_HOURS;
  let changed = false;

  Object.keys(serverStore).forEach((friendId) => {
    const list = Array.isArray(serverStore[friendId]) ? serverStore[friendId] : [];
    const filtered = list.filter((msg) => (msg.createdAt || 0) >= cutoff);
    if (filtered.length !== list.length) {
      serverStore[friendId] = filtered;
      changed = true;
    }
  });

  if (changed) {
    writeJsonStore(CHAT_SERVER_SIM_KEY, serverStore);
  }
}

function getLocalMessagesForFriend(friendId) {
  pruneExpiredServerMessages();
  const localStore = readJsonStore(CHAT_LOCAL_KEY, {});
  const list = Array.isArray(localStore[friendId]) ? localStore[friendId] : [];
  if (list.length > 0) return list;

  return [
    {
      id: "welcome_" + friendId,
      sender: FRIENDS_DIRECTORY.find((f) => f.id === friendId)?.name || "Friend",
      text: "হ্যালো! চ্যাট সার্ভারে ৪৮ ঘণ্টা থাকে এবং আপনার লোকাল স্টোরেজে সেভ হয়।",
      createdAt: Date.now()
    }
  ];
}

function saveMessageBothPlaces(friendId, msgObj) {
  const localStore = readJsonStore(CHAT_LOCAL_KEY, {});
  const serverStore = readJsonStore(CHAT_SERVER_SIM_KEY, {});

  localStore[friendId] = Array.isArray(localStore[friendId]) ? localStore[friendId] : [];
  serverStore[friendId] = Array.isArray(serverStore[friendId]) ? serverStore[friendId] : [];

  localStore[friendId].push(msgObj);
  serverStore[friendId].push(msgObj);

  writeJsonStore(CHAT_LOCAL_KEY, localStore);
  writeJsonStore(CHAT_SERVER_SIM_KEY, serverStore);
}

function selectFriendChat(friendId) {
  selectedFriendId = friendId;
  renderFriendsAndChat();
}

function sendFriendMessage() {
  if (isLockdownActive()) return;
  if (!getActiveSession()) {
    openAuthModal();
    return;
  }
  if (isUserBanned24h()) {
    showToast("২৪ ঘণ্টার ব্লক চলাকালীন মেসেজ পাঠানো যাবে না।");
    return;
  }

  const input = document.getElementById("chatTextInput");
  const text = String(input?.value ?? "").trim();
  if (!text) return;

  if (hasViolationTerm(text)) {
    triggerUserBan24h();
    return;
  }

  const session = getActiveSession();
  const msgObj = {
    id: "msg_" + Date.now(),
    sender: session.name,
    text,
    createdAt: Date.now()
  };

  saveMessageBothPlaces(selectedFriendId, msgObj);
  if (input) input.value = "";
  renderChatMessages();
}

function clearSavedChats() {
  localStorage.removeItem(CHAT_LOCAL_KEY);
  renderChatMessages();
  showToast("লোকাল স্টোরেজের চ্যাট মুছে ফেলা হয়েছে।");
}

function renderFriendsAndChat() {
  const listEl = document.getElementById("friendListBox");
  const titleEl = document.getElementById("activeFriendTitle");
  const activeFriend = FRIENDS_DIRECTORY.find((f) => f.id === selectedFriendId) || FRIENDS_DIRECTORY[0];

  if (titleEl && activeFriend) {
    titleEl.textContent = activeFriend.name;
  }

  if (listEl) {
    listEl.innerHTML = FRIENDS_DIRECTORY.map((f) => {
      const isActive = f.id === selectedFriendId;
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px; margin-top:8px; border-radius:10px; background:var(--bg-elevated); ${isActive ? "border:1px solid var(--accent-cyan);" : ""}">
          <div>
            <strong>${escapeHtmlSafe(f.name)}</strong>
            <div class="tiny-note">${escapeHtmlSafe(f.status)}</div>
          </div>
          <button type="button" class="${isActive ? "btn-vibrant" : "btn-ghost"}" onclick="selectFriendChat('${f.id}')">Chat</button>
        </div>
      `;
    }).join("");
  }

  renderChatMessages();
}

function renderChatMessages() {
  const box = document.getElementById("messageListBox");
  if (!box) return;

  const messages = getLocalMessagesForFriend(selectedFriendId);
  box.innerHTML = messages.map((m) => `
    <div style="padding:8px 11px; border-radius:10px; background:var(--bg-elevated);">
      <strong>${escapeHtmlSafe(m.sender)}</strong>
      <div style="margin-top:3px; font-size:0.88rem;">${escapeHtmlSafe(m.text)}</div>
    </div>
  `).join("");
  box.scrollTop = box.scrollHeight;
}