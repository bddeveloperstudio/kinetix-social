import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCWUdpBQCJ2rYxadZakRXO3US_p3h2OF04",
  authDomain: "bd-developer-studio.firebaseapp.com",
  projectId: "bd-developer-studio",
  storageBucket: "bd-developer-studio.firebasestorage.app",
  messagingSenderId: "260900785093",
  appId: "1:260900785093:web:e2f5110580e0212be019ac",
  measurementId: "G-W3NYWP091B"
};

const app = initializeApp(firebaseConfig);
if (typeof window !== "undefined" && window.location && window.location.protocol !== "file:") {
  try { getAnalytics(app); } catch (_) {}
}

const auth = getAuth(app);
const db = getFirestore(app);
const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

async function loginOrRegisterUser(name, email, password) {
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return { ok: true, user: cred.user };
  } catch (err) {
    if (err.code === "auth/user-not-found" || err.code === "auth/invalid-credential") {
      const created = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "users", created.user.uid), {
        name: String(name || "User").trim(),
        email,
        role: "user",
        bannedUntil: 0,
        createdAt: serverTimestamp()
      }, { merge: true });
      return { ok: true, user: created.user };
    }
    return { ok: false, error: err.message };
  }
}

async function resetUserPassword(email) {
  try {
    await sendPasswordResetEmail(auth, email);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function logoutFirebaseUser() {
  await signOut(auth);
}

async function createFeedPostCloud(postData) {
  const ref = await addDoc(collection(db, "posts"), {
    author: postData.author,
    uid: auth.currentUser?.uid || "",
    text: postData.text || "",
    imageUrl: postData.imageUrl || "",
    createdAtMs: Date.now(),
    createdAt: serverTimestamp()
  });
  return ref.id;
}

async function fetchFeedPostsCloud() {
  const q = query(collection(db, "posts"), orderBy("createdAtMs", "desc"), limit(30));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

async function sendChatMessageCloud(roomId, senderName, text) {
  const nowMs = Date.now();
  const payload = {
    roomId,
    sender: senderName,
    uid: auth.currentUser?.uid || "",
    text,
    createdAtMs: nowMs,
    expiresAtMs: nowMs + FORTY_EIGHT_HOURS_MS,
    createdAt: serverTimestamp()
  };
  const docRef = await addDoc(collection(db, "chats"), payload);
  return { id: docRef.id, ...payload };
}

async function purgeExpiredServerChats(roomId) {
  const cutoffMs = Date.now() - FORTY_EIGHT_HOURS_MS;
  const q = query(
    collection(db, "chats"),
    where("roomId", "==", roomId),
    where("createdAtMs", "<", cutoffMs)
  );
  const snap = await getDocs(q);
  await Promise.all(snap.docs.map((item) => deleteDoc(item.ref)));
}

async function fetchPlatformConfigCloud() {
  const snap = await getDoc(doc(db, "platformConfig", "main"));
  return snap.exists() ? snap.data() : null;
}

window.KinetixFirebase = {
  app,
  auth,
  db,
  loginOrRegisterUser,
  resetUserPassword,
  logoutFirebaseUser,
  createFeedPostCloud,
  fetchFeedPostsCloud,
  sendChatMessageCloud,
  purgeExpiredServerChats,
  fetchPlatformConfigCloud
};