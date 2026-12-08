function openAuthEntry() {
  const accs = read(K_ACCS, []);
  $("savedAccBox").innerHTML = accs.length
    ? accs.map((a, i) => `<div class="item"><div><strong>${esc(a.firstName)} ${esc(a.lastName)}</strong><div class="mut">${esc(a.handle)}</div></div><button type="button" class="btn btn-s" onclick="switchSavedAcc(${i})">Quick Switch</button></div>`).join("")
    : "";
  showStep("entry"); $("authModal").classList.remove("hidden");
}

function showStep(s) {
  ["entry", "login", "name", "birth", "gender", "contact", "password"].forEach((k) => $(`step-${k}`)?.classList.toggle("hidden", k !== s));
  $("authStepTitle").textContent = `Step: ${s.toUpperCase()}`;
}

function goStep(s) {
  if (s === "birth" && !$("regFirst").value.trim()) return toast("প্রথম নাম দিন।");
  if (s === "password" && !$("regContact").value.trim()) return toast("Gmail বা মোবাইল দিন।");
  showStep(s);
}

function loginExistingUser() {
  const idVal = $("loginIdInp").value.trim().toLowerCase(), passVal = $("loginPassInp").value;
  const matched = read(K_ACCS, []).find((a) => (String(a.contact || "").toLowerCase() === idVal || String(a.handle || "").toLowerCase() === idVal) && (!a.password || a.password === passVal));
  if (!matched) return toast("অ্যাকাউন্ট বা পাসওয়ার্ড মেলেনি।");
  write(K_USER, matched); syncUserToDirectory(matched); closeAuthModal(); syncPlatform(); renderProfile(); toast(`${matched.firstName} লগইন সফল!`);
}

function switchSavedAcc(i) { const accs = read(K_ACCS, []); if (!accs[i]) return; write(K_USER, accs[i]); syncUserToDirectory(accs[i]); closeAuthModal(); syncPlatform(); renderProfile(); }
function logoutUser() { toast("লগ আউট হয়েছে।"); openAuthEntry(); }

function createAccountDirect() {
  const first = $("regFirst").value.trim(), last = $("regLast").value.trim(), gender = $("regGender").value, contact = $("regContact").value.trim(), password = $("regPass").value;
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password)) return toast("শক্তিশালী পাসওয়ার্ড দিন (8+ chars, A-z, 0-9)।");
  const slug = `${first}-${last || "user"}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const newU = { ...user(), id: slug, firstName: first, lastName: last, handle: `@${slug.slice(0, 14)}`, contact, password, gender, verified: false, profilePage: null };
  write(K_USER, newU); syncUserToDirectory(newU);
  const accs = read(K_ACCS, []).filter((x) => x.id !== newU.id); accs.unshift(newU); write(K_ACCS, accs.slice(0, 8));
  closeAuthModal(); syncPlatform(); renderProfile(); toast("অ্যাকাউন্ট তৈরি হয়েছে!");
}

function closeAuthModal() { $("authModal").classList.add("hidden"); }