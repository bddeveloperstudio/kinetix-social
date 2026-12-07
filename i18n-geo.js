const GEO_CITIES = {
  "Bangladesh": ["Saidpur", "Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna", "Rangpur", "Barishal", "Cumilla", "Cox's Bazar", "Gazipur", "Narayanganj", "Mymensingh", "Bogura", "Jessore"],
  "India": ["New Delhi", "Mumbai", "Kolkata", "Bengaluru", "Chennai", "Hyderabad", "Pune", "Ahmedabad", "Jaipur", "Lucknow", "Kochi", "Guwahati"],
  "United States": ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Miami", "Seattle", "San Francisco", "Dallas", "Boston"],
  "United Kingdom": ["London", "Manchester", "Birmingham", "Leeds", "Glasgow", "Liverpool", "Edinburgh", "Bristol"],
  "Saudi Arabia": ["Riyadh", "Jeddah", "Mecca", "Medina", "Dammam", "Khobar", "Abha"],
  "United Arab Emirates": ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Al Ain", "Ras Al Khaimah"],
  "Canada": ["Toronto", "Vancouver", "Montreal", "Calgary", "Ottawa", "Edmonton", "Winnipeg"],
  "Australia": ["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide", "Gold Coast", "Canberra"],
  "Germany": ["Berlin", "Munich", "Hamburg", "Frankfurt", "Cologne", "Stuttgart"],
  "France": ["Paris", "Lyon", "Marseille", "Toulouse", "Nice", "Bordeaux"],
  "Spain": ["Madrid", "Barcelona", "Valencia", "Seville", "Bilbao", "Malaga"],
  "Japan": ["Tokyo", "Osaka", "Kyoto", "Yokohama", "Sapporo", "Fukuoka", "Nagoya"],
  "Malaysia": ["Kuala Lumpur", "George Town", "Johor Bahru", "Ipoh", "Malacca", "Kota Kinabalu"],
  "Singapore": ["Singapore City", "Jurong", "Woodlands", "Tampines", "Orchard"],
  "Qatar": ["Doha", "Al Wakrah", "Al Rayyan", "Lusail"],
  "Turkey": ["Istanbul", "Ankara", "Izmir", "Antalya", "Bursa"]
};

const ALL_COUNTRIES = [
  ...Object.keys(GEO_CITIES),
  "Afghanistan", "Argentina", "Bahrain", "Belgium", "Brazil", "China", "Denmark",
  "Egypt", "Finland", "Greece", "Indonesia", "Ireland", "Italy", "Kuwait", "Maldives",
  "Mexico", "Nepal", "Netherlands", "New Zealand", "Norway", "Oman", "Pakistan",
  "Philippines", "Poland", "Portugal", "South Korea", "Sri Lanka", "Sweden", "Switzerland", "Thailand", "Vietnam"
];

const ALL_LANGUAGES = [
  { code: "bn", label: "বাংলা (BN)" },
  { code: "en", label: "English (EN)" },
  { code: "hi", label: "हिन्दी (HI)" },
  { code: "ar", label: "العربية (AR)" },
  { code: "es", label: "Español (ES)" },
  { code: "fr", label: "Français (FR)" },
  { code: "de", label: "Deutsch (DE)" },
  { code: "pt", label: "Português (PT)" },
  { code: "ja", label: "日本語 (JA)" },
  { code: "zh", label: "中文 (ZH)" },
  { code: "tr", label: "Türkçe (TR)" },
  { code: "ur", label: "اردو (UR)" },
  { code: "ms", label: "Bahasa Melayu (MS)" },
  { code: "id", label: "Bahasa Indonesia (ID)" },
  { code: "ko", label: "한국어 (KO)" },
  { code: "it", label: "Italiano (IT)" },
  { code: "ru", label: "Русский (RU)" },
  { code: "th", label: "ไทย (TH)" },
  { code: "vi", label: "Tiếng Việt (VI)" }
];

const BASE_DICT = {
  bn: {
    navHome: "Home", navFriends: "Friends", navProfile: "Profile", navChats: "Chats", navAlerts: "Alerts",
    accountBtn: "Account", langLabel: "ভাষা (All Countries)",
    menuProfile: "👤 প্রোফাইল ও এডিট", menuFriends: "👥 ফ্রেন্ডস", menuAuth: "🔐 লগইন / নতুন অ্যাকাউন্ট", menuLogout: "🚪 Log out",
    searchIdPh: "নাম বা প্রোফাইল লিংক দিয়ে আইডি খুঁজুন...", captionPh: "পোস্ট বা রিলের ক্যাপশন লিখুন...",
    photoBtn: "📷 ছবি", videoBtn: "🎬 ভিডিও/রিল", musicBtn: "🎵 মিউজিক", musicNone: "মিউজিক: নেই",
    createStory: "+ Create story", postBtn: "Post / Reel", storiesTitle: "Stories", friendsTitle: "Friends",
    statPhotos: "Photos", statPosts: "Posts", statReels: "Reels/Videos",
    myPageTitle: "আমার প্রোফাইল পেজ (সর্বোচ্চ ১টি পেজ)", noPageYet: "এখনো কোনো পেজ তৈরি করা হয়নি।",
    pageNameLbl: "পেজের নাম", pageCatLbl: "ক্যাটাগরি", pageAboutLbl: "পেজের বিবরণ", createPageBtn: "Create My Page",
    editProfileTitle: "Edit Profile", avBtn: "🖼️ প্রোফাইল ছবি", covBtn: "🌄 কভার ছবি",
    firstNameLbl: "First Name", lastNameLbl: "Last Name (পদবি)", bioLbl: "Bio", saveProfileBtn: "Save Profile",
    chatsTitle: "Chats", chatSearchPh: "ফ্রেন্ডের নাম বা লিংক দিয়ে খুঁজুন...", msgPh: "মেসেজ লিখুন...", sendBtn: "Send",
    notifTitle: "Notifications", lockTitle: "প্ল্যাটফর্ম আপডেট / লকডাউন চলছে", captionLbl: "Story ক্যাপশন / লেখা",
    likeTxt: "Like", commentTxt: "Comment", shareTxt: "Share", saveTxt: "Save",
    countryLbl: "দেশ (Country)", placeScrollLbl: "ওই দেশের জায়গাগুলো (স্ক্রল করে বেছে নিন)"
  },
  en: {
    navHome: "Home", navFriends: "Friends", navProfile: "Profile", navChats: "Chats", navAlerts: "Alerts",
    accountBtn: "Account", langLabel: "Language (All Countries)",
    menuProfile: "👤 Profile & Edit", menuFriends: "👥 Friends", menuAuth: "🔐 Login / New Account", menuLogout: "🚪 Log out",
    searchIdPh: "Search ID by name or profile link...", captionPh: "Write a post or reel caption...",
    photoBtn: "📷 Photo", videoBtn: "🎬 Video/Reel", musicBtn: "🎵 Music", musicNone: "Music: None",
    createStory: "+ Create story", postBtn: "Post / Reel", storiesTitle: "Stories", friendsTitle: "Friends",
    statPhotos: "Photos", statPosts: "Posts", statReels: "Reels/Videos",
    myPageTitle: "My Profile Page (Max 1 Page)", noPageYet: "No page created yet.",
    pageNameLbl: "Page Name", pageCatLbl: "Category", pageAboutLbl: "About Page", createPageBtn: "Create My Page",
    editProfileTitle: "Edit Profile", avBtn: "🖼️ Avatar Photo", covBtn: "🌄 Cover Photo",
    firstNameLbl: "First Name", lastNameLbl: "Last Name", bioLbl: "Bio", saveProfileBtn: "Save Profile",
    chatsTitle: "Chats", chatSearchPh: "Search friend by name or link...", msgPh: "Write a message...", sendBtn: "Send",
    notifTitle: "Notifications", lockTitle: "Platform Maintenance / Lockdown", captionLbl: "Story Caption",
    likeTxt: "Like", commentTxt: "Comment", shareTxt: "Share", saveTxt: "Save",
    countryLbl: "Country", placeScrollLbl: "Places in Selected Country (Scroll to pick)"
  },
  hi: {
    navHome: "होम", navFriends: "मित्र", navProfile: "प्रोफ़ाइल", navChats: "चैट", navAlerts: "अलर्ट",
    accountBtn: "अकाउंट", langLabel: "भाषा (सभी देश)",
    menuProfile: "👤 प्रोफ़ाइल और एडिट", menuFriends: "👥 मित्र", menuAuth: "🔐 लॉगिन / नया खाता", menuLogout: "🚪 लॉग आउट",
    searchIdPh: "नाम या लिंक से आईडी खोजें...", captionPh: "पोस्ट या रील का कैप्शन लिखें...",
    photoBtn: "📷 फ़ोटो", videoBtn: "🎬 वीडियो/रील", musicBtn: "🎵 म्यूज़िक", musicNone: "म्यूज़िक: कोई नहीं",
    createStory: "+ स्टोरी बनाएं", postBtn: "पोस्ट / रील", storiesTitle: "स्टोरीज़", friendsTitle: "मित्र",
    statPhotos: "फ़ोटो", statPosts: "पोस्ट", statReels: "रील/वीडियो",
    myPageTitle: "मेरा प्रोफ़ाइल पेज (अधिकतम 1 पेज)", noPageYet: "अभी तक कोई पेज नहीं बना है।",
    pageNameLbl: "पेज का नाम", pageCatLbl: "श्रेणी", pageAboutLbl: "पेज के बारे में", createPageBtn: "पेज बनाएं",
    editProfileTitle: "प्रोफ़ाइल एडिट करें", avBtn: "🖼️ प्रोफ़ाइल फ़ोटो", covBtn: "🌄 कवर फ़ोटो",
    firstNameLbl: "पहला नाम", lastNameLbl: "उपनाम", bioLbl: "बायो", saveProfileBtn: "प्रोफ़ाइल सेव करें",
    chatsTitle: "चैट", chatSearchPh: "नाम या लिंक से मित्र खोजें...", msgPh: "संदेश लिखें...", sendBtn: "भेजें",
    notifTitle: "सूचनाएं", lockTitle: "अपडेट / लॉकडाउन जारी है", captionLbl: "स्टोरी कैप्शन",
    likeTxt: "पसंद", commentTxt: "कमेंट", shareTxt: "शेयर", saveTxt: "सेव",
    countryLbl: "देश", placeScrollLbl: "इस देश के स्थान (स्क्रॉल करके चुनें)"
  },
  ar: {
    navHome: "الرئيسية", navFriends: "الأصدقاء", navProfile: "الملف", navChats: "الدردشة", navAlerts: "التنبيهات",
    accountBtn: "الحساب", langLabel: "اللغة",
    menuProfile: "👤 الملف والتعديل", menuFriends: "👥 الأصدقاء", menuAuth: "🔐 دخول / حساب جديد", menuLogout: "🚪 خروج",
    searchIdPh: "ابحث بالاسم أو الرابط...", captionPh: "اكتب وصف المنشور أو الريل...",
    photoBtn: "📷 صورة", videoBtn: "🎬 فيديو/ريل", musicBtn: "🎵 موسيقى", musicNone: "الموسيقى: لا يوجد",
    createStory: "+ إضافة قصة", postBtn: "نشر", storiesTitle: "القصص", friendsTitle: "الأصدقاء",
    statPhotos: "الصور", statPosts: "المنشورات", statReels: "الفيديوهات",
    myPageTitle: "صفحة ملفي (صفحة واحدة كحد أقصى)", noPageYet: "لم يتم إنشاء صفحة بعد.",
    pageNameLbl: "اسم الصفحة", pageCatLbl: "الفئة", pageAboutLbl: "نبذة عن الصفحة", createPageBtn: "إنشاء الصفحة",
    editProfileTitle: "تعديل الملف الشخصي", avBtn: "🖼️ صورة شخصية", covBtn: "🌄 صورة الغلاف",
    firstNameLbl: "الاسم الأول", lastNameLbl: "اسم العائلة", bioLbl: "نبذة", saveProfileBtn: "حفظ الملف",
    chatsTitle: "الدردشة", chatSearchPh: "ابحث عن صديق...", msgPh: "اكتب رسالة...", sendBtn: "إرسال",
    notifTitle: "الإشعارات", lockTitle: "تحديث المنصة", captionLbl: "وصف القصة",
    likeTxt: "إعجاب", commentTxt: "تعليق", shareTxt: "مشاركة", saveTxt: "حفظ",
    countryLbl: "الدولة", placeScrollLbl: "أماكن الدولة (مرر للاختيار)"
  }
};

function getDict(code) {
  return BASE_DICT[code] || BASE_DICT.en;
}

function getPlacesForCountry(countryName) {
  if (GEO_CITIES[countryName] && GEO_CITIES[countryName].length) return GEO_CITIES[countryName];
  return [`${countryName} Central`, `${countryName} North`, `${countryName} South`, `${countryName} East`, `${countryName} West`, `${countryName} Capital Area`];
}