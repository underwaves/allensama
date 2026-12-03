/**
 * ====================================================================
 * Allensama - Admin Backoffice Controller
 * ระบบจัดการหลังบ้านสำหรับ อัลเลนซัง (แบมแบม)
 * ====================================================================
 */

document.addEventListener("DOMContentLoaded", () => {
  // Initialize Logout Button Handler
  initLogout();

  // Check Authentication Gate (Starts dashboard only if verified)
  initAuthGate();
});

let currentData = null;
let dashboardStarted = false;

async function startDashboard() {
  if (dashboardStarted) return;
  dashboardStarted = true;

  const adminWrapper = document.getElementById("adminWrapper");
  if (adminWrapper) adminWrapper.style.display = "flex";

  // 1. Initialize Navigation Tabs & Dashboard Controls
  initTabs();
  bindGlobalEvents();
  initDreamySparkles();
  initAdminCustomizer();

  // 2. Fetch Protected Unmasked Admin Data from Cloudflare Server
  const token = safeSessionGet("ALLENSAMA_ADMIN_TOKEN");
  if (token) {
    try {
      const res = await fetch("/api/admin/data", {
        headers: { "Authorization": "Bearer " + token }
      });
      if (res.ok) {
        const fullData = await res.json();
        if (fullData && fullData.shop && !fullData.error) {
          window.ALLENSAMA_CONFIG = fullData;
          if (window.DataManager) {
            window.DataManager._cachedData = fullData;
          }
        }
      }
    } catch (e) {
      console.warn("Could not fetch /api/admin/data, using cached data", e);
    }
  }

  // 3. Populate All Tabs & Tables
  loadAllData();
}

/* --------------------------------------------------------------------
   1. Logout Controller
   -------------------------------------------------------------------- */
// Safe storage helpers for iOS / Safari Private Browsing mode
const memoryStorage = {};
window.memoryStorage = memoryStorage;
function safeSessionGet(key) {
  try {
    return sessionStorage.getItem(key) || memoryStorage[key] || null;
  } catch (e) {
    return memoryStorage[key] || null;
  }
}
function safeSessionSet(key, val) {
  try {
    sessionStorage.setItem(key, val);
  } catch (e) {}
  memoryStorage[key] = val;
}
function safeSessionRemove(key) {
  try {
    sessionStorage.removeItem(key);
  } catch (e) {}
  delete memoryStorage[key];
}

function handleAdminLogout() {
  const token = safeSessionGet("ALLENSAMA_ADMIN_TOKEN");
  if (token) {
    try {
      fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Authorization": "Bearer " + token }
      }).catch(() => {});
    } catch (e) {}
  }
  safeSessionRemove("ALLENSAMA_ADMIN_TOKEN");
  safeSessionRemove("ALLENSAMA_ADMIN_AUTH");
  safeSessionRemove("ALLENSAMA_PIN_FAILS");
  safeSessionRemove("ALLENSAMA_PIN_LOCK");

  const adminWrapper = document.getElementById("adminWrapper");
  const gate = document.getElementById("pinLoginGate");
  const pinInput = document.getElementById("adminPinInput");
  const errMsg = document.getElementById("pinErrorMsg");

  if (pinInput) pinInput.value = "";
  if (errMsg) errMsg.textContent = "";

  if (adminWrapper) adminWrapper.style.display = "none";
  if (gate) {
    gate.style.display = "flex";
    gate.style.opacity = "1";
  }

  // Smooth instant reload to login screen
  window.location.reload();
}

function initLogout() {
  const logoutBtns = document.querySelectorAll("#btnLogout, .btn-admin-logout");
  logoutBtns.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      handleAdminLogout();
    });
  });
}

/* --------------------------------------------------------------------
   2. Authentication Gate (Server-Side PIN Security & iOS Compatibility)
   -------------------------------------------------------------------- */
function normalizePinString(val) {
  if (!val) return "";
  const thaiNums = ["๐", "๑", "๒", "๓", "๔", "๕", "๖", "๗", "๘", "๙"];
  const thaiKeyRow = {
    "ๅ": "1", "/": "2", "-": "3", "ภ": "4", "ถ": "5", "ุ": "6", "ึ": "7", "ค": "8", "ต": "9", "จ": "0"
  };
  let str = String(val).trim();
  thaiNums.forEach((t, i) => {
    str = str.split(t).join(String(i));
  });
  for (const [thKey, num] of Object.entries(thaiKeyRow)) {
    str = str.split(thKey).join(num);
  }
  return str.replace(/\D/g, "");
}

function initAuthGate() {
  const gate = document.getElementById("pinLoginGate");
  const input = document.getElementById("adminPinInput");
  const btn = document.getElementById("btnPinSubmit");
  const form = document.getElementById("pinLoginForm");
  const errMsg = document.getElementById("pinErrorMsg");
  const adminWrapper = document.getElementById("adminWrapper");
  const btnToggleEye = document.getElementById("btnTogglePinVisibility");
  const eyeIcon = document.getElementById("eyeIcon");

  // Check if session already authenticated with server
  const existingToken = safeSessionGet("ALLENSAMA_ADMIN_TOKEN");
  if (existingToken) {
    fetch("/api/auth/verify", {
      headers: { "Authorization": "Bearer " + existingToken }
    })
      .then(res => res.json())
      .then(data => {
        if (data.authenticated) {
          if (gate) gate.style.display = "none";
          startDashboard();
        } else {
          safeSessionRemove("ALLENSAMA_ADMIN_TOKEN");
          safeSessionRemove("ALLENSAMA_ADMIN_AUTH");
          if (gate) {
            gate.style.display = "flex";
            gate.style.opacity = "1";
          }
          if (adminWrapper) adminWrapper.style.display = "none";
        }
      })
      .catch(() => {
        // Fallback for temporary network glitch if token exists
        if (gate) gate.style.display = "none";
        if (adminWrapper) adminWrapper.style.display = "flex";
      });
  } else {
    if (gate) {
      gate.style.display = "flex";
      gate.style.opacity = "1";
    }
    if (adminWrapper) adminWrapper.style.display = "none";
  }

  async function handleAuth() {
    if (!input) return;
    const enteredPin = normalizePinString(input.value);
    if (!enteredPin) {
      if (errMsg) {
        errMsg.style.color = "#EF476F";
        errMsg.textContent = "กรุณากรอกรหัส PIN ค่ะ";
      }
      return;
    }

    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังตรวจสอบ...';
    }
    if (errMsg) errMsg.textContent = "";

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: enteredPin })
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success && data.token) {
        safeSessionSet("ALLENSAMA_ADMIN_TOKEN", data.token);
        safeSessionSet("ALLENSAMA_ADMIN_AUTH", "true");
        if (errMsg) errMsg.textContent = "";

        gate.style.opacity = "0";
        setTimeout(() => {
          gate.style.display = "none";
        }, 300);

        startDashboard();
        showAdminToast(data.message || "ยินดีต้อนรับสู่ระบบหลังบ้าน Allensama Café ค่า ✨");
      } else {
        if (errMsg) {
          errMsg.style.color = "#EF476F";
          errMsg.textContent = data.message || "รหัส PIN ไม่ถูกต้องค่ะ";
        }
        input.value = "";
      }
    } catch (err) {
      if (errMsg) {
        errMsg.style.color = "#EF476F";
        errMsg.textContent = "ไม่สามารถเชื่อมต่อระบบยืนยันตัวตนได้ กรุณาลองใหม่อีกครั้งค่ะ";
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-key"></i> เข้าสู่ระบบ (Sign In)';
      }
    }
  }

  // Toggle PIN visibility (Eye icon)
  if (btnToggleEye && input && eyeIcon) {
    btnToggleEye.addEventListener("click", () => {
      const isPwd = input.type === "password";
      input.type = isPwd ? "text" : "password";
      eyeIcon.className = isPwd ? "fa-solid fa-eye-slash" : "fa-solid fa-eye";
      btnToggleEye.setAttribute("title", isPwd ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน");
    });
  }

  // Submit on Form submit (Supports iPad "Go" / "Enter" / Tap button)
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      handleAuth();
    });
  }
  if (btn) {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      handleAuth();
    });
  }
}

/* --------------------------------------------------------------------
   2. Tab Navigation
   -------------------------------------------------------------------- */
function initTabs() {
  const tabBtns = document.querySelectorAll(".admin-tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;

      tabBtns.forEach((b) => b.classList.remove("active"));
      tabPanels.forEach((p) => p.classList.remove("active"));

      btn.classList.add("active");
      const targetPanel = document.getElementById(`tab-${target}`);
      if (targetPanel) {
        targetPanel.classList.add("active");
        try {
          btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
          window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (e) {}
      }
    });
  });
}

/* --------------------------------------------------------------------
   3. Load All Data into Dashboard
   -------------------------------------------------------------------- */
function loadAllData() {
  currentData = window.DataManager ? window.DataManager.get() : window.ALLENSAMA_CONFIG;

  // Update Metrics
  updateMetrics();

  // Populate Shop Info Form
  populateShopForm();

  // Load Café BGM Settings
  loadBgmSettings();

  // Render Queue Table
  renderQueueTable();

  // Render Menu Pricing Form
  renderMenuPricingList();

  // Render Gallery List
  renderGalleryList();

  // Render Loyalty Cards List (Auto-sync all queue customers)
  syncAllQueueCustomersToLoyalty(true);
  renderLoyaltyList();
  updateLoyaltyMetrics();

  // Sync with Cloudflare KV in background
  if (window.DataManager && typeof window.DataManager.syncFromCloud === "function") {
    window.DataManager.syncFromCloud((cloudData) => {
      currentData = cloudData;
      updateMetrics();
      populateShopForm();
      loadBgmSettings();
      renderQueueTable();
      renderMenuPricingList();
      renderGalleryList();
      syncAllQueueCustomersToLoyalty(true);
      renderLoyaltyList();
      updateLoyaltyMetrics();
    }).then(cloudData => {
      if (!cloudData && currentData && currentData.shop) {
        window.DataManager.saveToCloud(currentData);
      }
    });
  }
}

function updateMetrics() {
  const queue = currentData.queue || [];
  const menu = currentData.commissionMenu || [];
  const gallery = currentData.gallery || [];

  const totalQ = queue.length;
  const doingQ = queue.filter((q) => q.status === "in-progress").length;
  const waitingQ = queue.filter((q) => q.status === "waiting").length;
  const doneQ = queue.filter((q) => q.status === "completed").length;

  document.getElementById("admMetricTotalQ").textContent = totalQ;
  document.getElementById("admMetricDoingQ").textContent = doingQ;
  document.getElementById("admMetricDoneQ").textContent = doneQ;
  document.getElementById("admMetricMenuCount").textContent = menu.length;

  // Shop Status Switch
  const statusToggle = document.getElementById("shopIsOpenToggle");
  if (statusToggle) {
    statusToggle.checked = currentData.shop.isOpen;
  }
}

/* --------------------------------------------------------------------
   4. Shop Info & Overview Form
   -------------------------------------------------------------------- */
function updateAllAdminMascotIcons(mascotImg) {
  if (!mascotImg) return;
  // 1. Sidebar Brand Icon
  const sidebarBrandImgs = document.querySelectorAll(".admin-sidebar .admin-brand-icon img, #adminSidebarMascotImg");
  sidebarBrandImgs.forEach(img => { img.src = mascotImg; });

  // 2. Profile Preview in Tab 6 Customizer
  const previewBrandImgs = document.querySelectorAll(".profile-preview-box .admin-brand-icon img, #profilePreviewMascotImg");
  previewBrandImgs.forEach(img => { img.src = mascotImg; });

  // 3. PIN Login Gate
  const pinMascotImgs = document.querySelectorAll(".pin-mascot img, #pinMascotImg");
  pinMascotImgs.forEach(img => { img.src = mascotImg; });

  // 4. Mascot Settings Preview
  const mascotPreview = document.getElementById("shopMascotImgPreview");
  if (mascotPreview && mascotPreview.src !== mascotImg) {
    mascotPreview.src = mascotImg;
  }

  // Adjust preview & pin gate fit based on whether image has background
  if (typeof checkImageHasBackground === "function") {
    checkImageHasBackground(mascotImg, (hasBg) => {
      if (mascotPreview) {
        mascotPreview.style.objectFit = hasBg ? "cover" : "contain";
        mascotPreview.style.borderRadius = hasBg ? "50%" : "0";
      }
      pinMascotImgs.forEach(img => {
        img.style.objectFit = hasBg ? "cover" : "contain";
        img.style.borderRadius = hasBg ? "50%" : "0";
      });
    });
  }
}

function populateShopForm() {
  const s = currentData.shop || {};
  const c = currentData.contacts || {};

  document.getElementById("shopNameInput").value = s.name || "Allensama";
  document.getElementById("shopOwnerInput").value = s.owner || "อัลเลนซัง";
  document.getElementById("shopBadgeInput").value = s.statusBadge || "☕ เปิดรับคอมมิชชั่นตามปกติ (Open)";
  document.getElementById("shopWelcomeQuote").value = s.welcomeQuote || "";

  if (c.facebook) document.getElementById("contactFb").value = c.facebook.handle || "KumaSama";
  if (c.instagram) document.getElementById("contactIg").value = c.instagram.handle || "isabe_1223";
  if (c.twitter) document.getElementById("contactX").value = c.twitter.handle || "AllenSama";

  // Mascot Info & Quotes
  const mascotImg = s.mascotImage || "assets/images/decor/decor-chef-cherry.png";
  const mascotUrlInput = document.getElementById("shopMascotUrl");
  const mascotPreview = document.getElementById("shopMascotImgPreview");
  const mascotNameInput = document.getElementById("shopMascotName");
  const mascotQuotesInput = document.getElementById("shopMascotQuotes");

  if (mascotUrlInput) mascotUrlInput.value = mascotImg;
  if (mascotPreview) mascotPreview.src = mascotImg;
  if (mascotNameInput) mascotNameInput.value = s.mascotName || "เชฟครีมมี่ (Creamy Chef)";
  const mascotShapeSelect = document.getElementById("shopMascotShape");
  if (mascotShapeSelect) mascotShapeSelect.value = s.mascotShape || "auto";

  // Sync mascot icon immediately on load
  updateAllAdminMascotIcons(mascotImg);
  if (mascotQuotesInput) {
    const qList = Array.isArray(s.mascotQuotes) && s.mascotQuotes.length > 0 ? s.mascotQuotes : [
      "ยินดีต้อนรับสู่ Allensama Studio ค่า ☕✨",
      "แวะจิบกาแฟอุ่น ๆ แล้วชมตัวอย่างผลงานก่อนได้เลยนะคะ ♡",
      "วันนี้รับเป็น Chibi Frappe หรือภาพวาด Portrait ดีคะ 🍰",
      "สามารถเช็กคิวงานและระยะเวลาเสิร์ฟที่บอร์ดด้านล่างได้เลยค่ะ 🐾",
      "ปรึกษาบรีฟหรือโทนสีที่ชอบ ทักแชทหาอัลเลนซังได้เสมอนะคะ ✨",
      "พร้อมสร้างสรรค์ผลงานภาพวาดที่ตรงใจคุณที่สุดค่ะ 🎨"
    ];
    mascotQuotesInput.value = qList.join("\n");
  }
}

function saveShopSettings() {
  currentData.shop.name = document.getElementById("shopNameInput").value;
  currentData.shop.owner = document.getElementById("shopOwnerInput").value;
  currentData.shop.statusBadge = document.getElementById("shopBadgeInput").value;
  currentData.shop.welcomeQuote = document.getElementById("shopWelcomeQuote").value;
  currentData.shop.isOpen = document.getElementById("shopIsOpenToggle").checked;

  const mascotPreview = document.getElementById("shopMascotImgPreview");
  const mascotUrlInput = document.getElementById("shopMascotUrl");
  const mascotVal = (mascotPreview && mascotPreview.dataset.uploadedBase64) ||
                    (mascotUrlInput && mascotUrlInput.value.trim() && !mascotUrlInput.value.trim().startsWith("[") ? mascotUrlInput.value.trim() : null);
  if (mascotVal) {
    currentData.shop.mascotImage = mascotVal;
  }

  if (!currentData.contacts) currentData.contacts = {};
  if (currentData.contacts.facebook) currentData.contacts.facebook.handle = document.getElementById("contactFb").value;
  if (currentData.contacts.instagram) currentData.contacts.instagram.handle = document.getElementById("contactIg").value;
  if (currentData.contacts.twitter) currentData.contacts.twitter.handle = document.getElementById("contactX").value;

  persistData("บันทึกการตั้งค่าร้านค้าเรียบร้อยแล้วค่ะ ♡");
}

function saveMascotSettings() {
  if (!currentData.shop) currentData.shop = {};

  const mascotPreview = document.getElementById("shopMascotImgPreview");
  const mascotUrlVal = document.getElementById("shopMascotUrl").value.trim();
  const mascotUrl = (mascotPreview && mascotPreview.dataset.uploadedBase64) ||
                    (mascotUrlVal && !mascotUrlVal.startsWith("[") ? mascotUrlVal : "") ||
                    (mascotPreview && mascotPreview.src && !mascotPreview.src.startsWith("blob:") ? mascotPreview.src : "") ||
                    "assets/images/decor/decor-chef-cherry.png";
  const mascotName = document.getElementById("shopMascotName").value.trim() || "น้องครีมมี่ (Creamy-chan)";
  const rawQuotes = document.getElementById("shopMascotQuotes").value.trim();
  const quotes = rawQuotes
    ? rawQuotes.split("\n").map(q => q.trim()).filter(Boolean)
    : [
        "ยินดีต้อนรับสู่ Allensama Studio ค่า ☕✨",
        "แวะจิบกาแฟอุ่น ๆ แล้วชมตัวอย่างผลงานก่อนได้เลยนะคะ ♡",
        "วันนี้รับเป็น Chibi Frappe หรือภาพวาด Portrait ดีคะ 🍰",
        "สามารถเช็กคิวงานและระยะเวลาเสิร์ฟที่บอร์ดด้านล่างได้เลยค่ะ 🐾",
        "ปรึกษาบรีฟหรือโทนสีที่ชอบ ทักแชทหาอัลเลนซังได้เสมอนะคะ ✨",
        "พร้อมสร้างสรรค์ผลงานภาพวาดที่ตรงใจคุณที่สุดค่ะ 🎨"
      ];

  currentData.shop.mascotImage = mascotUrl;
  currentData.shop.mascotName = mascotName;
  currentData.shop.mascotQuotes = quotes;
  const mascotShapeSelect = document.getElementById("shopMascotShape");
  if (mascotShapeSelect) {
    currentData.shop.mascotShape = mascotShapeSelect.value;
  }

  // Immediately update icons across all admin headers & sidebars
  updateAllAdminMascotIcons(mascotUrl);

  persistData("บันทึกรูปมาสคอตและคำพูดน้องแมวเรียบร้อยแล้วค่ะ! 🐱✨");
}

/* --------------------------------------------------------------------
   4.1 Café BGM (YouTube) Settings
   -------------------------------------------------------------------- */
function extractYouTubeId(url) {
  if (!url) return '';
  url = url.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(url)) return url;
  const regExp = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/;
  const match = url.match(regExp);
  return match ? match[1] : '';
}

let adminPreviewPlayer = null;
let isAdminPreviewPlaying = false;

function updateBgmDetectedBadge(url) {
  const id = extractYouTubeId(url);
  const idElem = document.getElementById("bgmDetectedId");
  const status = document.getElementById("bgmValidStatus");
  if (!idElem || !status) return;

  if (id) {
    idElem.textContent = id;
    status.textContent = "✓ ตรวจพบรหัสวิดีโอ พร้อมเชื่อมต่อ";
    status.style.color = "#2E7D32";
  } else {
    idElem.textContent = "ไม่พบรหัส";
    status.textContent = "กรุณาระบุลิงก์ YouTube ที่ถูกต้อง";
    status.style.color = "#C2185B";
  }
}

function loadBgmSettings() {
  const b = currentData.bgm || {
    enabled: true,
    youtubeUrl: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
    title: "Allensama Café Lofi BGM ☕✨",
    volume: 50,
    autoplay: true,
    loop: true
  };

  const toggle = document.getElementById("bgmEnabledToggle");
  const urlInput = document.getElementById("bgmYoutubeUrl");
  const titleInput = document.getElementById("bgmTitleInput");
  const volSlider = document.getElementById("bgmVolumeSlider");
  const volLabel = document.getElementById("bgmVolumeLabel");
  const autoToggle = document.getElementById("bgmAutoplayToggle");

  if (toggle) toggle.checked = b.enabled !== false;
  if (urlInput) urlInput.value = b.youtubeUrl || "";
  if (titleInput) titleInput.value = b.title || "Allensama Café Lofi BGM ☕✨";
  if (volSlider) {
    volSlider.value = typeof b.volume === "number" ? b.volume : 50;
    if (volLabel) volLabel.textContent = `${volSlider.value}%`;
  }
  if (autoToggle) autoToggle.checked = b.autoplay !== false;

  updateBgmDetectedBadge(b.youtubeUrl);
}

function saveBgmSettings() {
  if (!currentData.bgm) currentData.bgm = {};

  const enabled = document.getElementById("bgmEnabledToggle").checked;
  const url = document.getElementById("bgmYoutubeUrl").value.trim();
  const title = document.getElementById("bgmTitleInput").value.trim() || "Allensama Café Lofi BGM ☕✨";
  const volume = parseInt(document.getElementById("bgmVolumeSlider").value, 10) || 50;
  const autoplay = document.getElementById("bgmAutoplayToggle").checked;

  currentData.bgm.enabled = enabled;
  currentData.bgm.youtubeUrl = url;
  currentData.bgm.title = title;
  currentData.bgm.volume = volume;
  currentData.bgm.autoplay = autoplay;
  currentData.bgm.loop = true;

  persistData("บันทึกการตั้งค่าเพลงประกอบร้านเรียบร้อยแล้วค่ะ! 🎵✨");
}

function toggleAdminBgmPreview() {
  const url = document.getElementById("bgmYoutubeUrl").value.trim();
  const videoId = extractYouTubeId(url);
  const btn = document.getElementById("btnPreviewBgm");
  if (!videoId) {
    alert("กรุณาระบุลิงก์ YouTube ที่ถูกต้องก่อนทดลองฟังค่ะ ☕");
    return;
  }

  if (isAdminPreviewPlaying && adminPreviewPlayer) {
    try {
      adminPreviewPlayer.pauseVideo();
    } catch (e) {}
    isAdminPreviewPlaying = false;
    if (btn) btn.innerHTML = '<i class="fa-solid fa-play"></i> ทดลองฟัง';
    return;
  }

  const vol = parseInt(document.getElementById("bgmVolumeSlider").value, 10) || 50;

  if (!document.getElementById("adminPreviewAudioWrapper")) {
    const wrap = document.createElement("div");
    wrap.id = "adminPreviewAudioWrapper";
    wrap.style.cssText = "position:fixed;width:200px;height:200px;bottom:0;left:0;opacity:0.001;pointer-events:none;z-index:-1;overflow:hidden;";
    wrap.innerHTML = '<div id="adminPreviewFrame"></div>';
    document.body.appendChild(wrap);
  }

  if (!window.YT) {
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  }

  const startPlayback = () => {
    if (!adminPreviewPlayer) {
      adminPreviewPlayer = new window.YT.Player("adminPreviewFrame", {
        videoId: videoId,
        playerVars: { autoplay: 1, controls: 0, playsinline: 1, origin: window.location.origin },
        events: {
          onReady: (e) => {
            try {
              const iframe = e.target.getIframe ? e.target.getIframe() : document.querySelector("#adminPreviewAudioWrapper iframe");
              if (iframe) iframe.setAttribute("allow", "autoplay; encrypted-media");
            } catch (err) {}
            try {
              e.target.unMute();
              e.target.setVolume(vol);
              e.target.playVideo();
            } catch (err) {}
            isAdminPreviewPlaying = true;
            if (btn) btn.innerHTML = '<i class="fa-solid fa-pause"></i> หยุดทดลองฟัง';
          },
          onStateChange: (e) => {
            if (e.data === 1) {
              isAdminPreviewPlaying = true;
              if (btn) btn.innerHTML = '<i class="fa-solid fa-pause"></i> หยุดทดลองฟัง';
            } else if (e.data === 2 || e.data === 0) {
              isAdminPreviewPlaying = false;
              if (btn) btn.innerHTML = '<i class="fa-solid fa-play"></i> ทดลองฟัง';
            }
          }
        }
      });
    } else {
      try {
        adminPreviewPlayer.loadVideoById(videoId);
        adminPreviewPlayer.unMute();
        adminPreviewPlayer.setVolume(vol);
        adminPreviewPlayer.playVideo();
      } catch (err) {}
      isAdminPreviewPlaying = true;
      if (btn) btn.innerHTML = '<i class="fa-solid fa-pause"></i> หยุดทดลองฟัง';
    }
  };

  if (window.YT && window.YT.Player) {
    startPlayback();
  } else {
    window.onYouTubeIframeAPIReady = startPlayback;
  }
}


/* --------------------------------------------------------------------
   5. Queue Management
   -------------------------------------------------------------------- */
function renderQueueTable() {
  const tbody = document.getElementById("admQueueTbody");
  if (!tbody) return;

  const queue = currentData.queue || [];
  if (queue.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 24px;">ยังไม่มีคิวงานในระบบค่ะ</td></tr>`;
    return;
  }

  tbody.innerHTML = queue
    .map(
      (item, idx) => `
    <tr>
      <td style="white-space: nowrap; text-align: center;"><strong>#${escapeHTML(item.id)}</strong></td>
      <td style="white-space: nowrap;"><strong>${escapeHTML(item.clientName)}</strong></td>
      <td style="white-space: nowrap;">${escapeHTML(item.type)}</td>
      <td style="white-space: nowrap; text-align: center;">
        <span class="status-pill ${["waiting", "in-progress", "completed"].includes(item.status) ? item.status : "waiting"}">
          ${escapeHTML(item.statusText)}
        </span>
      </td>
      <td style="white-space: nowrap;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <div style="width: 70px; height: 6px; background: #EEE; border-radius: 3px; overflow: hidden; flex-shrink: 0;">
            <div style="width: ${Math.min(100, Math.max(0, Number(item.progress) || 0))}%; height: 100%; background: var(--adm-pink-accent);"></div>
          </div>
          <span style="font-size: 0.78rem; font-weight: 600;">${Math.min(100, Math.max(0, Number(item.progress) || 0))}%</span>
        </div>
      </td>
      <td style="white-space: nowrap;">${escapeHTML(item.dateBooked)}</td>
      <td style="white-space: nowrap;">
        <div style="display: flex; gap: 6px;">
          <button class="adm-btn adm-btn-primary" style="padding: 4px 8px; font-size: 0.78rem;" data-queue-stamp="${escapeHTML(item.clientName)}" title="ประทับตราอุ้งเท้าแมว +1 แสตมป์ให้ลูกค้ารายนี้">
            <i class="fa-solid fa-stamp"></i>
          </button>
          <button class="adm-btn adm-btn-outline" style="padding: 4px 10px; font-size: 0.8rem;" onclick="cycleQueueStatus(${idx})" title="เปลี่ยนสถานะ">
            <i class="fa-solid fa-arrows-rotate"></i>
          </button>
          <button class="adm-btn adm-btn-yellow" style="padding: 4px 10px; font-size: 0.8rem;" onclick="openEditQueueModal(${idx})" title="แก้ไข">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="adm-btn adm-btn-danger" style="padding: 4px 10px; font-size: 0.8rem;" onclick="deleteQueueItem(${idx})" title="ลบคิว">
            <i class="fa-solid fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>
  `
    )
    .join("");

  tbody.querySelectorAll("[data-queue-stamp]").forEach((button) => {
    button.addEventListener("click", () => quickStampFromQueue(button.dataset.queueStamp));
  });
}

function cycleQueueStatus(idx) {
  const item = currentData.queue[idx];
  if (!item) return;

  if (item.status === "waiting") {
    item.status = "in-progress";
    item.statusText = "กำลังดำเนินงาน";
    item.progress = 50;
    item.currentStep = "กำลังลงสี & เก็บแสงเงา";
  } else if (item.status === "in-progress") {
    item.status = "completed";
    item.statusText = "เสร็จสิ้น (พร้อมส่งมอบ)";
    item.progress = 100;
    item.currentStep = "ส่งไฟล์เรียบร้อยแล้วทาง Google Drive ♡";
    item.completionDate = new Date().toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric" });
  } else {
    item.status = "waiting";
    item.statusText = "รอคิว";
    item.progress = 10;
    item.currentStep = "ตกลงบรีฟ รอเริ่มงาน";
  }

  persistData(`อัปเดตสถานะคิว #${item.id} เรียบร้อยแล้ว!`);
  renderQueueTable();
  updateMetrics();
}

function deleteQueueItem(idx) {
  const item = currentData.queue[idx];
  if (!item) return;
  if (confirm(`ต้องการลบคิว #${item.id} (${item.clientName}) ใช่หรือไม่?`)) {
    currentData.queue.splice(idx, 1);
    persistData(`ลบคิว #${item.id} เรียบร้อยแล้ว`);
    renderQueueTable();
    updateMetrics();
  }
}

let editingQueueIndex = -1;

function openEditQueueModal(idx = -1) {
  editingQueueIndex = idx;
  const modal = document.getElementById("queueModal");
  const title = document.getElementById("queueModalTitle");

  if (idx >= 0) {
    const q = currentData.queue[idx];
    title.textContent = `แก้ไขคิวงาน #${q.id}`;
    document.getElementById("qModalId").value = q.id;
    document.getElementById("qModalClient").value = q.clientName;
    document.getElementById("qModalType").value = q.type;
    document.getElementById("qModalStatus").value = q.status;
    document.getElementById("qModalProgress").value = q.progress;
    document.getElementById("qModalStep").value = q.currentStep;
    document.getElementById("qModalDate").value = q.dateBooked;
    document.getElementById("qModalEstDate").value = q.estimatedDone || "";
  } else {
    title.textContent = "เพิ่มคิวงานใหม่";
    const nextNum = (currentData.queue.length + 1).toString().padStart(2, "0");
    document.getElementById("qModalId").value = `Q${nextNum}`;
    document.getElementById("qModalClient").value = "";
    document.getElementById("qModalType").value = "Chibi / SD Style";
    document.getElementById("qModalStatus").value = "waiting";
    document.getElementById("qModalProgress").value = 10;
    document.getElementById("qModalStep").value = "รอคิวเริ่มลงมือ";
    document.getElementById("qModalDate").value = new Date().toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric" });
    document.getElementById("qModalEstDate").value = "ภายใน 7 วัน";
  }

  modal.classList.add("active");
}

function closeQueueModal() {
  document.getElementById("queueModal").classList.remove("active");
}

function saveQueueModal() {
  const id = document.getElementById("qModalId").value.trim();
  const clientName = document.getElementById("qModalClient").value.trim();
  const type = document.getElementById("qModalType").value.trim();
  const status = document.getElementById("qModalStatus").value;
  const progress = parseInt(document.getElementById("qModalProgress").value, 10) || 0;
  const currentStep = document.getElementById("qModalStep").value.trim();
  const dateBooked = document.getElementById("qModalDate").value.trim();
  const estimatedDone = document.getElementById("qModalEstDate").value.trim();

  let statusText = "รอคิว";
  if (status === "in-progress") statusText = "กำลังดำเนินงาน";
  if (status === "completed") statusText = "เสร็จสิ้น (พร้อมส่งมอบ)";

  const newObj = {
    id,
    clientName,
    type,
    status,
    statusText,
    progress,
    currentStep,
    dateBooked,
    estimatedDone
  };

  if (editingQueueIndex >= 0) {
    currentData.queue[editingQueueIndex] = newObj;
  } else {
    currentData.queue.push(newObj);
  }

  closeQueueModal();
  syncAllQueueCustomersToLoyalty(true);
  persistData("บันทึกข้อมูลคิวงานเรียบร้อยแล้วค่ะ!");
  renderQueueTable();
  updateMetrics();
}

/* --------------------------------------------------------------------
   6. Commission Menu & Pricing
   -------------------------------------------------------------------- */
function renderMenuPricingList() {
  const container = document.getElementById("admMenuList");
  if (!container) return;

  const menu = currentData.commissionMenu || [];
  if (menu.length === 0) {
    container.innerHTML = `
      <div class="admin-card" style="text-align: center; padding: 40px; color: var(--adm-coffee-soft);">
        <i class="fa-solid fa-mug-hot" style="font-size: 2.5rem; color: #FFD1DC; margin-bottom: 12px; display: block;"></i>
        <p>ยังไม่มีเมนูคอมมิชชั่น กดปุ่ม <b>"เพิ่มเมนูคอมมิชชั่นใหม่"</b> ด้านบนได้เลยค่ะ</p>
      </div>
    `;
    return;
  }

  container.innerHTML = menu
    .map(
      (item, idx) => `
    <div class="admin-card" style="margin-bottom: 20px; border-left: 6px solid var(--adm-pink-main);">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 58px; height: 58px; border-radius: 14px; overflow: hidden; background: #FFF; border: 2px solid #FFD8E0; flex-shrink: 0; box-shadow: 0 4px 10px rgba(107, 68, 35, 0.06);">
            <img src="${escapeHTML(item.image || 'assets/images/sample-chibi.svg')}" alt="${escapeHTML(item.title)}" style="width: 100%; height: 100%; object-fit: cover;">
          </div>
          <div>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <h3 style="font-size: 1.25rem; font-family: 'Itim'; color: var(--adm-coffee-dark); margin: 0;">
                ${escapeHTML(item.category)}: ${escapeHTML(item.title)}
              </h3>
              <span class="status-pill waiting" style="font-size: 0.75rem;">${escapeHTML(item.badge || 'แนะนำ')}</span>
            </div>
            <p style="font-size: 0.85rem; color: var(--adm-coffee-soft); margin-top: 4px; margin-bottom: 0;">${escapeHTML(item.subtitle || '')}</p>
          </div>
        </div>

        <!-- Menu Action Buttons -->
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button class="adm-btn adm-btn-yellow" style="padding: 7px 14px; font-size: 0.82rem;" onclick="openEditMenuModal(${idx})">
            <i class="fa-solid fa-pen-to-square"></i> แก้ไขเมนูละเอียด
          </button>
          <button class="adm-btn adm-btn-danger" style="padding: 7px 14px; font-size: 0.82rem;" onclick="deleteMenuItem(${idx})">
            <i class="fa-solid fa-trash"></i> ลบเมนู
          </button>
        </div>
      </div>

      <!-- Quick Inline Price & Days Editor -->
      <div class="form-grid" style="margin-top: 16px; padding-top: 14px; border-top: 1.5px dashed #FFE4E9;">
        <div class="form-group">
          <label class="form-label">💰 ราคาที่แสดงบนเว็บ (แก้ไขด่วน):</label>
          <input type="text" class="form-input" id="menuPrice_${idx}" value="${escapeHTML(item.price)}" placeholder="เช่น ฿ 350.- หรือ ฿ 550.-">
        </div>

        <div class="form-group">
          <label class="form-label">📝 หมายเหตุราคา (Price Note):</label>
          <input type="text" class="form-input" id="menuPriceNote_${idx}" value="${escapeHTML(item.priceNote || '')}" placeholder="เช่น (การใช้งานส่วนบุคคล)">
        </div>

        <div class="form-group">
          <label class="form-label">⏱️ ระยะเวลาทำงานโดยประมาณ:</label>
          <input type="text" class="form-input" id="menuDays_${idx}" value="${escapeHTML(item.estimatedDays || '')}" placeholder="เช่น 3 - 5 วัน">
        </div>
      </div>
    </div>
  `
    )
    .join("");
}

function saveMenuPricing() {
  const menu = currentData.commissionMenu || [];
  menu.forEach((item, idx) => {
    const priceInput = document.getElementById(`menuPrice_${idx}`);
    const noteInput = document.getElementById(`menuPriceNote_${idx}`);
    const daysInput = document.getElementById(`menuDays_${idx}`);

    if (priceInput) item.price = priceInput.value.trim();
    if (noteInput) item.priceNote = noteInput.value.trim();
    if (daysInput) item.estimatedDays = daysInput.value.trim();
  });

  persistData("อัปเดตราคาคอมมิชชั่นเรียบร้อยแล้วค่ะ! ☕✨");
}

function openAddMenuModal() {
  document.getElementById("menuEditIndex").value = "-1";
  document.getElementById("menuModalTitle").innerHTML = "<i class='fa-solid fa-mug-hot' style='color: var(--adm-pink-accent);'></i> เพิ่มเมนูคอมมิชชั่นใหม่ ☕";
  document.getElementById("menuModalTitleInput").value = "";
  document.getElementById("menuModalCategory").value = "Chibi";
  document.getElementById("menuModalBadge").value = "🍓 Signature Drink";
  document.getElementById("menuModalDays").value = "3 - 5 วัน";
  document.getElementById("menuModalPrice").value = "฿ 350.-";
  document.getElementById("menuModalPriceNote").value = "(การใช้งานส่วนบุคคล)";
  document.getElementById("menuModalSubtitle").value = "";
  document.getElementById("menuModalFeatures").value = "ความละเอียด 300 DPI (PNG พื้นหลังใส)\nแก้งานร่างได้ 2 ครั้ง\nใช้งานส่วนบุคคล";
  document.getElementById("menuModalImgUrl").value = "assets/images/sample-chibi.svg";
  const previewEl = document.getElementById("menuImgPreview");
  if (previewEl) {
    previewEl.src = "assets/images/sample-chibi.svg";
    previewEl.dataset.uploadedBase64 = "";
  }
  const badge = document.getElementById("menuCompressStatus");
  if (badge) badge.style.display = "none";
  document.getElementById("btnSaveMenuModal").innerHTML = "<i class='fa-solid fa-plus'></i> เพิ่มเมนูคอมมิชชั่น";
  document.getElementById("menuModal").classList.add("active");
}

function openEditMenuModal(idx) {
  const item = currentData.commissionMenu[idx];
  if (!item) return;

  document.getElementById("menuEditIndex").value = idx;
  document.getElementById("menuModalTitle").innerHTML = "<i class='fa-solid fa-pen-to-square' style='color: var(--adm-pink-accent);'></i> แก้ไขเมนูคอมมิชชั่น ✏️";
  document.getElementById("menuModalTitleInput").value = item.title || "";
  document.getElementById("menuModalCategory").value = item.category || "";
  document.getElementById("menuModalBadge").value = item.badge || "แนะนำ";
  document.getElementById("menuModalDays").value = item.estimatedDays || "";
  document.getElementById("menuModalPrice").value = item.price || "";
  document.getElementById("menuModalPriceNote").value = item.priceNote || "";
  document.getElementById("menuModalSubtitle").value = item.subtitle || "";
  document.getElementById("menuModalFeatures").value = Array.isArray(item.features) ? item.features.join("\n") : "";
  const previewEl = document.getElementById("menuImgPreview");
  if (previewEl) {
    previewEl.src = item.image || "assets/images/sample-chibi.svg";
    if (item.image && item.image.startsWith("data:")) {
      previewEl.dataset.uploadedBase64 = item.image;
      document.getElementById("menuModalImgUrl").value = `[รูปภาพเดิมที่บันทึกไว้ (${Math.round((item.image.length * 3 / 4) / 1024)} KB)]`;
    } else {
      previewEl.dataset.uploadedBase64 = "";
      document.getElementById("menuModalImgUrl").value = item.image || "assets/images/sample-chibi.svg";
    }
  }
  const badge = document.getElementById("menuCompressStatus");
  if (badge) {
    badge.className = "adm-compress-badge";
    badge.innerHTML = '<i class="fa-solid fa-image"></i> มีรูปภาพเดิมพร้อมใช้งาน';
    badge.style.display = "inline-flex";
  }
  document.getElementById("btnSaveMenuModal").innerHTML = "<i class='fa-solid fa-floppy-disk'></i> บันทึกการแก้ไขเมนู";
  document.getElementById("menuModal").classList.add("active");
}

function closeMenuModal() {
  const modal = document.getElementById("menuModal");
  if (modal) modal.classList.remove("active");
}

function deleteMenuItem(idx) {
  const item = currentData.commissionMenu[idx];
  const name = item ? `${item.category}: ${item.title}` : "เมนูนี้";
  if (confirm(`ต้องการลบ ${name} ใช่หรือไม่?`)) {
    currentData.commissionMenu.splice(idx, 1);
    persistData("ลบเมนูคอมมิชชั่นเรียบร้อยแล้ว");
    renderMenuPricingList();
  }
}

function saveMenuModal() {
  const editIdx = parseInt(document.getElementById("menuEditIndex").value, 10);
  const title = document.getElementById("menuModalTitleInput").value.trim() || "Commission Item";
  const category = document.getElementById("menuModalCategory").value.trim() || "General";
  const badge = document.getElementById("menuModalBadge").value.trim() || "แนะนำ";
  const estimatedDays = document.getElementById("menuModalDays").value.trim() || "3 - 7 วัน";
  const price = document.getElementById("menuModalPrice").value.trim() || "฿ 350.-";
  const priceNote = document.getElementById("menuModalPriceNote").value.trim() || "(การใช้งานส่วนบุคคล)";
  const subtitle = document.getElementById("menuModalSubtitle").value.trim() || "งานวาดคอมมิชชั่นน่ารักๆ";
  const featuresRaw = document.getElementById("menuModalFeatures").value.trim();
  const features = featuresRaw
    ? featuresRaw.split("\n").map(f => f.trim()).filter(Boolean)
    : ["ความละเอียด 300 DPI", "แก้งานร่างได้ 2 ครั้ง"];
  const previewEl = document.getElementById("menuImgPreview");
  const urlVal = document.getElementById("menuModalImgUrl").value.trim();
  const image = (previewEl && previewEl.dataset.uploadedBase64) ||
                (urlVal && !urlVal.startsWith("[") ? urlVal : "") ||
                (previewEl && previewEl.src && !previewEl.src.startsWith("blob:") ? previewEl.src : "") ||
                "assets/images/sample-chibi.svg";

  const menuObj = {
    id: editIdx >= 0 && currentData.commissionMenu[editIdx]?.id ? currentData.commissionMenu[editIdx].id : `menu-${Date.now()}`,
    category,
    title,
    subtitle,
    price,
    priceNote,
    estimatedDays,
    features,
    image,
    badge
  };

  if (editIdx >= 0) {
    currentData.commissionMenu[editIdx] = menuObj;
    persistData("แก้ไขข้อมูลเมนูคอมมิชชั่นเรียบร้อยแล้วค่ะ! ☕✨");
  } else {
    currentData.commissionMenu.push(menuObj);
    persistData("เพิ่มเมนูคอมมิชชั่นใหม่เรียบร้อยแล้วค่ะ! ☕✨");
  }

  closeMenuModal();
  renderMenuPricingList();
}

/* --------------------------------------------------------------------
   7. Gallery Management (Add, Edit, Delete with File Upload)
   -------------------------------------------------------------------- */
function renderGalleryList() {
  const container = document.getElementById("admGalleryGrid");
  if (!container) return;

  const gallery = currentData.gallery || [];
  if (gallery.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--adm-coffee-soft);">
        <i class="fa-solid fa-images" style="font-size: 2.5rem; color: #FFD1DC; margin-bottom: 12px; display: block;"></i>
        <p>ยังไม่มีภาพผลงานในแกลเลอรี กดปุ่ม <b>"เพิ่มภาพผลงานใหม่"</b> ด้านบนได้เลยค่ะ</p>
      </div>
    `;
    return;
  }

  container.innerHTML = gallery
    .map(
      (item, idx) => `
    <div style="background: #FFF; border-radius: 18px; border: 2px solid #FFE4E9; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 4px 14px rgba(107, 68, 35, 0.05); transition: transform 0.2s ease;">
      <div style="width: 100%; aspect-ratio: 1/1; background: #FAF7F2; position: relative; overflow: hidden;">
        <img src="${escapeHTML(item.image)}" alt="${escapeHTML(item.title)}" style="width: 100%; height: 100%; object-fit: cover;">
        <span style="position: absolute; top: 10px; left: 10px; background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(8px); padding: 3px 10px; border-radius: 9999px; font-size: 0.72rem; font-weight: 700; color: var(--adm-pink-accent); border: 1px solid #FFD1DC; box-shadow: 0 2px 6px rgba(0,0,0,0.06);">
          ${escapeHTML(item.categoryName || item.category)}
        </span>
      </div>
      <div style="padding: 14px; display: flex; flex-direction: column; gap: 6px; flex-grow: 1;">
        <h4 style="font-size: 1.05rem; color: var(--adm-coffee-dark); font-weight: 700; font-family: 'Prompt'; margin: 0;">${escapeHTML(item.title)}</h4>
        <p style="font-size: 0.8rem; color: var(--adm-coffee-soft); line-height: 1.35; flex-grow: 1; margin: 0;">${escapeHTML(item.description || '')}</p>
        
        <!-- Action Buttons: Edit & Delete -->
        <div class="adm-gal-actions" style="display: flex; gap: 8px; margin-top: 12px; padding-top: 10px; border-top: 1.5px dashed #FFE4E9;">
          <button class="adm-btn adm-btn-yellow" style="flex: 1; padding: 8px 10px; font-size: 0.82rem; white-space: nowrap; justify-content: center; min-width: 0;" onclick="openEditGalleryModal(${idx})">
            <i class="fa-solid fa-pen-to-square"></i> <span>แก้ไขภาพ</span>
          </button>
          <button class="adm-btn adm-btn-danger" style="flex: 1; padding: 8px 10px; font-size: 0.82rem; white-space: nowrap; justify-content: center; min-width: 0;" onclick="deleteGalleryItem(${idx})">
            <i class="fa-solid fa-trash"></i> <span>ลบภาพ</span>
          </button>
        </div>
      </div>
    </div>
  `
    )
    .join("");
}

function deleteGalleryItem(idx) {
  const item = currentData.gallery[idx];
  const name = item ? item.title : "ภาพนี้";
  if (confirm(`ต้องการลบภาพ "${name}" ออกจากแกลเลอรีใช่หรือไม่?`)) {
    currentData.gallery.splice(idx, 1);
    persistData("ลบภาพผลงานเรียบร้อยแล้ว");
    renderGalleryList();
  }
}

function openAddGalleryModal() {
  document.getElementById("galEditIndex").value = "-1";
  document.getElementById("galModalTitle").innerHTML = "<i class='fa-solid fa-paintbrush' style='color: var(--adm-pink-accent);'></i> เพิ่มภาพผลงานใหม่ 🎨";
  document.getElementById("galTitle").value = "";
  document.getElementById("galCategory").value = "chibi";
  document.getElementById("galUrl").value = "";
  const previewEl = document.getElementById("galImgPreview");
  if (previewEl) {
    previewEl.src = "assets/images/sample-chibi.svg";
    previewEl.dataset.uploadedBase64 = "";
  }
  document.getElementById("galDesc").value = "";
  document.getElementById("galTags").value = "Chibi, Pastel, Cafe";
  const badge = document.getElementById("galCompressStatus");
  if (badge) badge.style.display = "none";
  document.getElementById("btnSaveGalModal").innerHTML = "<i class='fa-solid fa-plus'></i> เพิ่มผลงานลงแกลเลอรี";
  document.getElementById("galleryModal").classList.add("active");
}

function openEditGalleryModal(idx) {
  const item = currentData.gallery[idx];
  if (!item) return;

  document.getElementById("galEditIndex").value = idx;
  document.getElementById("galModalTitle").innerHTML = "<i class='fa-solid fa-pen-to-square' style='color: var(--adm-pink-accent);'></i> แก้ไขภาพผลงาน ✏️";
  document.getElementById("galTitle").value = item.title || "";
  document.getElementById("galCategory").value = item.category || "chibi";
  const previewEl = document.getElementById("galImgPreview");
  if (previewEl) {
    previewEl.src = item.image || "assets/images/sample-chibi.svg";
    if (item.image && item.image.startsWith("data:")) {
      previewEl.dataset.uploadedBase64 = item.image;
      document.getElementById("galUrl").value = `[รูปภาพเดิมที่บันทึกไว้ (${Math.round((item.image.length * 3 / 4) / 1024)} KB)]`;
    } else {
      previewEl.dataset.uploadedBase64 = "";
      document.getElementById("galUrl").value = item.image || "";
    }
  }
  document.getElementById("galDesc").value = item.description || "";
  document.getElementById("galTags").value = Array.isArray(item.tags) ? item.tags.join(", ") : (item.tags || "");
  const badge = document.getElementById("galCompressStatus");
  if (badge) {
    badge.className = "adm-compress-badge";
    badge.innerHTML = '<i class="fa-solid fa-image"></i> มีรูปภาพเดิมพร้อมใช้งาน';
    badge.style.display = "inline-flex";
  }
  document.getElementById("btnSaveGalModal").innerHTML = "<i class='fa-solid fa-floppy-disk'></i> บันทึกการแก้ไขภาพ";
  document.getElementById("galleryModal").classList.add("active");
}

function closeGalleryModal() {
  const modal = document.getElementById("galleryModal");
  if (modal) modal.classList.remove("active");
}

function saveGalleryModal() {
  const editIdx = parseInt(document.getElementById("galEditIndex").value, 10);
  const title = document.getElementById("galTitle").value.trim() || "New Artwork";
  const category = document.getElementById("galCategory").value;
  const previewEl = document.getElementById("galImgPreview");
  const urlVal = document.getElementById("galUrl").value.trim();
  const image = (previewEl && previewEl.dataset.uploadedBase64) ||
                (urlVal && !urlVal.startsWith("[") ? urlVal : "") ||
                (previewEl && previewEl.src && !previewEl.src.startsWith("blob:") ? previewEl.src : "") ||
                "assets/images/sample-chibi.svg";
  const desc = document.getElementById("galDesc").value.trim() || "ผลงานวาดโดย อัลเลนซัง";
  const tagsStr = document.getElementById("galTags").value.trim();
  const tags = tagsStr.split(",").map((t) => t.trim()).filter(Boolean);

  let categoryName = "Chibi / SD";
  if (category === "bustup") categoryName = "Bust-up";
  if (category === "halfbody") categoryName = "Half Body";
  if (category === "fullbody") categoryName = "Full Body";
  if (category === "custom") categoryName = "Character Design";
  if (category === "mascot") categoryName = "Mascot & Character";
  if (category === "other") categoryName = "Other";

  const artObj = {
    id: editIdx >= 0 && currentData.gallery[editIdx]?.id ? currentData.gallery[editIdx].id : `gal-${Date.now()}`,
    title,
    category,
    categoryName,
    image,
    description: desc,
    tags
  };

  if (editIdx >= 0) {
    currentData.gallery[editIdx] = artObj;
    persistData("แก้ไขข้อมูลภาพผลงานเรียบร้อยแล้วค่ะ! 🎨✨");
  } else {
    currentData.gallery.unshift(artObj);
    persistData("เพิ่มผลงานลงแกลเลอรีเรียบร้อยแล้วค่ะ! 🎨✨");
  }

  closeGalleryModal();
  renderGalleryList();
}

/* --------------------------------------------------------------------
   8. Loyalty Cards Management (บัตรสะสมแสตมป์)
   -------------------------------------------------------------------- */
let currentLoyaltyFilter = "all";

function setLoyaltyFilter(mode) {
  currentLoyaltyFilter = mode;
  document.querySelectorAll("#loyaltyFilterGroup button").forEach(b => {
    b.classList.toggle("active", b.dataset.loyaltyFilter === mode);
  });
  renderLoyaltyList(document.getElementById("searchLoyaltyInput")?.value);
}

function syncAllQueueCustomersToLoyalty(quiet = false) {
  if (!currentData.loyaltyCards) currentData.loyaltyCards = [];
  const queue = currentData.queue || [];
  let addedCount = 0;
  const todayStr = new Date().toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });

  queue.forEach((q) => {
    const rawName = (q.clientName || "").trim();
    if (!rawName) return;

    // Check if customer already has a loyalty card (case-insensitive)
    const exists = currentData.loyaltyCards.some(
      (c) => (c.customerName || "").trim().toLowerCase() === rawName.toLowerCase()
    );

    if (!exists) {
      currentData.loyaltyCards.push({
        id: `card-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        customerName: rawName,
        contact: q.type ? `คิวงาน: ${q.type}` : "ลูกค้าจากคิวงาน",
        stamps: q.status === "completed" ? 2 : 1,
        rewardClaimed: false,
        note: `เปิดบัตรอัตโนมัติจากคิวงาน #${q.id}`,
        updatedAt: todayStr
      });
      addedCount++;
    }
  });

  if (addedCount > 0) {
    persistData(`ซิงก์ลูกค้าจากคิวงานเข้าสู่บัตรสะสมแต้มเพิ่ม ${addedCount} ท่านเรียบร้อยแล้วค่ะ! 🐾✨`);
    renderLoyaltyList(document.getElementById("searchLoyaltyInput")?.value);
    updateLoyaltyMetrics();
    if (!quiet) {
      showAdminToast(`ดึงลูกค้าจากคิวงานเพิ่ม ${addedCount} ท่านเข้าสู่บัตรสะสมเรียบร้อยแล้วค่ะ! 🐾`);
    }
  } else if (!quiet) {
    showAdminToast("ลูกค้าทุกคนในคิวงานมีบัตรสะสมแต้มครบถ้วนแล้วค่ะ ✨");
  }
}

function setCustomerStamps(idx, count) {
  const item = currentData.loyaltyCards[idx];
  if (!item) return;

  const newStamps = Math.min(10, Math.max(0, parseInt(count, 10) || 0));
  item.stamps = newStamps;
  item.updatedAt = new Date().toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });

  if (newStamps === 10) {
    persistData(`🎉 ยินดีด้วย! "${item.customerName}" สะสมครบ 10 ดวงแล้วค่ะ! รับฟรีภาพวาด Mini Chibi! 🐾`);
  } else {
    persistData(`ตั้งค่าแสตมป์ของ "${item.customerName}" เป็น ${item.stamps}/10 ดวง 🐾`);
  }

  renderLoyaltyList(document.getElementById("searchLoyaltyInput")?.value);
  updateLoyaltyMetrics();
}

function renderLoyaltyList(searchKeyword = "") {
  const container = document.getElementById("admLoyaltyList");
  if (!container) return;

  const cards = currentData.loyaltyCards || [];
  let filtered = cards;

  // 1. Text Search Filter
  if (searchKeyword) {
    const q = searchKeyword.toLowerCase().trim();
    filtered = filtered.filter(
      (c) =>
        (c.customerName && c.customerName.toLowerCase().includes(q)) ||
        (c.contact && c.contact.toLowerCase().includes(q)) ||
        (c.note && c.note.toLowerCase().includes(q))
    );
  }

  // 2. Status Filter Chip (all / active / completed)
  if (currentLoyaltyFilter === "active") {
    filtered = filtered.filter((c) => (c.stamps || 0) < 10);
  } else if (currentLoyaltyFilter === "completed") {
    filtered = filtered.filter((c) => (c.stamps || 0) >= 10);
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="admin-card" style="text-align: center; padding: 40px; color: var(--adm-coffee-soft);">
        <i class="fa-solid fa-stamp" style="font-size: 2.5rem; color: #FFD1DC; margin-bottom: 12px; display: block;"></i>
        <p>ไม่พบบัตรสะสมแสตมป์ตามเงื่อนไขที่เลือกค่ะ</p>
        <button class="adm-btn adm-btn-yellow" style="margin-top: 10px;" onclick="syncAllQueueCustomersToLoyalty(false)">
          <i class="fa-solid fa-arrows-rotate"></i> ดึงลูกค้าจากคิวงานทั้งหมด
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered
    .map((item) => {
      const originalIdx = cards.indexOf(item);
      const stamps = Math.min(10, Math.max(0, item.stamps || 0));
      const isComplete = stamps >= 10;

      // Generate 10-slot visual stamp pills with interactive direct click!
      let slotsHtml = "";
      for (let s = 1; s <= 10; s++) {
        const isStamped = s <= stamps;
        const isFreeSlot = s === 10;

        if (isFreeSlot) {
          slotsHtml += `
            <div onclick="setCustomerStamps(${originalIdx}, ${s})" style="width: 42px; height: 42px; border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 700; cursor: pointer; transition: transform 0.15s ease, box-shadow 0.15s ease; ${
              isStamped
                ? 'background: #FFEAA7; border: 2.5px solid #FFD166; color: #D48806; box-shadow: 0 4px 10px rgba(255, 209, 102, 0.45); transform: scale(1.05);'
                : 'background: #FFF9E6; border: 2px dashed #FFEAA7; color: #D48806;'
            }" title="คลิกเพื่อตั้งแต้มเป็น ${s} (ของขวัญฟรีเมื่อครบ 10 ดวง)">
              <i class="fa-solid fa-cake-candles" style="font-size: 0.9rem;"></i>
              <span style="font-size: 0.62rem; line-height: 1;">FREE</span>
            </div>
          `;
        } else {
          slotsHtml += `
            <div onclick="setCustomerStamps(${originalIdx}, ${s})" style="width: 42px; height: 42px; border-radius: 12px; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 700; cursor: pointer; transition: transform 0.15s ease, box-shadow 0.15s ease; ${
              isStamped
                ? 'background: #FFF0F3; border: 2px solid #FFAAA6; color: #FF6584; box-shadow: 0 2px 6px rgba(255, 101, 132, 0.25);'
                : 'background: #FAF7F2; border: 1.5px solid #EADCC9; color: #B0A090;'
            }" title="คลิกเพื่อตั้งแต้มเป็น ${s} ดวง">
              ${isStamped ? '<i class="fa-solid fa-paw" style="font-size: 0.9rem;"></i>' : '<i class="fa-regular fa-circle-dot" style="font-size: 0.75rem;"></i>'}
              <span style="font-size: 0.64rem; line-height: 1;">${s}</span>
            </div>
          `;
        }
      }

      return `
        <div class="admin-card" style="margin-bottom: 0; padding: 22px; border-left: 6px solid ${isComplete ? '#FFD166' : 'var(--adm-pink-main)'};">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap;">
            
            <!-- Left: Customer info & status -->
            <div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <h3 style="font-size: 1.25rem; font-family: 'Prompt'; font-weight: 700; color: var(--adm-coffee-dark); margin: 0;">
                  ${escapeHTML(item.customerName)}
                </h3>
                <span class="status-pill ${isComplete ? 'completed' : 'in-progress'}" style="font-size: 0.75rem;">
                  <i class="fa-solid ${isComplete ? 'fa-gift' : 'fa-paw'}"></i> ${stamps} / 10 ดวง
                </span>
                ${
                  item.rewardClaimed
                    ? '<span style="background: #E8F5E9; color: #2E7D32; font-size: 0.72rem; font-weight: 700; padding: 3px 8px; border-radius: 9999px; border: 1px solid #A5D6A7;"><i class="fa-solid fa-circle-check"></i> รับภาพฟรีแล้ว</span>'
                    : (isComplete ? '<span style="background: #FFF9C4; color: #F57F17; font-size: 0.72rem; font-weight: 700; padding: 3px 8px; border-radius: 9999px; border: 1px solid #FFF59D;"><i class="fa-solid fa-bell"></i> รอรับภาพวาดฟรี!</span>' : '')
                }
              </div>
              <p style="font-size: 0.85rem; color: var(--adm-coffee-soft); margin-top: 4px; margin-bottom: 2px;">
                <i class="fa-solid fa-address-book" style="color: var(--adm-pink-accent);"></i> ${escapeHTML(item.contact || 'ไม่มีข้อมูลติดต่อ')}
                ${item.note ? ` • <span style="color: #6B4423;">${escapeHTML(item.note)}</span>` : ''}
              </p>
              <span style="font-size: 0.75rem; color: #B0A090;">อัปเดตล่าสุด: ${escapeHTML(item.updatedAt || 'วันนี้')}</span>
            </div>

            <!-- Right: Stamp Controls -->
            <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
              <button class="adm-btn adm-btn-primary" style="padding: 8px 14px; font-size: 0.85rem;" onclick="addStampToCustomer(${originalIdx})" title="ประทับตราอุ้งเท้าแมว +1">
                <i class="fa-solid fa-paw"></i> +1 แสตมป์
              </button>
              <button class="adm-btn adm-btn-outline" style="padding: 8px 12px; font-size: 0.85rem;" onclick="removeStampFromCustomer(${originalIdx})" title="ลดแสตมป์ -1">
                <i class="fa-solid fa-minus"></i>
              </button>
              ${
                isComplete && !item.rewardClaimed
                  ? `<button class="adm-btn adm-btn-yellow" style="padding: 8px 12px; font-size: 0.85rem;" onclick="toggleRewardClaimed(${originalIdx})"><i class="fa-solid fa-gift"></i> มอบของขวัญฟรี</button>`
                  : ''
              }
              <button class="adm-btn adm-btn-outline" style="padding: 8px 12px; font-size: 0.85rem;" onclick="openEditLoyaltyModal(${originalIdx})" title="แก้ไขข้อมูลบัตร">
                <i class="fa-solid fa-pen-to-square"></i>
              </button>
              <button class="adm-btn adm-btn-danger" style="padding: 8px 12px; font-size: 0.85rem;" onclick="deleteLoyaltyCard(${originalIdx})" title="ลบบัตรนี้">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </div>

          <!-- 10-Slot Visual Grid (Clickable) -->
          <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 14px; padding-top: 14px; border-top: 1.5px dashed #FFE4E9;">
            ${slotsHtml}
          </div>
        </div>
      `;
    })
    .join("");
}

function updateLoyaltyMetrics() {
  const cards = currentData.loyaltyCards || [];
  const total = cards.length;
  const completed = cards.filter((c) => (c.stamps || 0) >= 10).length;
  const active = total - completed;

  const elTotal = document.getElementById("admMetricTotalLoyalty");
  const elActive = document.getElementById("admMetricActiveLoyalty");
  const elDone = document.getElementById("admMetricCompletedLoyalty");

  if (elTotal) elTotal.textContent = total;
  if (elActive) elActive.textContent = active;
  if (elDone) elDone.textContent = completed;
}

function addStampToCustomer(idx) {
  const item = currentData.loyaltyCards[idx];
  if (!item) return;

  if (item.stamps >= 10) {
    showAdminToast(`ลูกค้า "${item.customerName}" สะสมครบ 10 ดวงแล้วค่ะ! 🎁`);
    return;
  }

  item.stamps = (item.stamps || 0) + 1;
  item.updatedAt = new Date().toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });

  if (item.stamps === 10) {
    persistData(`🎉 ยินดีด้วย! "${item.customerName}" สะสมครบ 10 ดวงแล้วค่ะ! รับฟรีภาพวาด Mini Chibi! 🐾`);
  } else {
    persistData(`ประทับตราให้ "${item.customerName}" สำเร็จ! ปัจจุบันสะสมได้ ${item.stamps}/10 ดวง 🐾`);
  }

  renderLoyaltyList(document.getElementById("searchLoyaltyInput")?.value);
  updateLoyaltyMetrics();
}

function removeStampFromCustomer(idx) {
  const item = currentData.loyaltyCards[idx];
  if (!item || item.stamps <= 0) return;

  item.stamps = Math.max(0, (item.stamps || 0) - 1);
  item.updatedAt = new Date().toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
  persistData(`ลดแสตมป์ของ "${item.customerName}" เหลือ ${item.stamps}/10 ดวง`);
  renderLoyaltyList(document.getElementById("searchLoyaltyInput")?.value);
  updateLoyaltyMetrics();
}

function toggleRewardClaimed(idx) {
  const item = currentData.loyaltyCards[idx];
  if (!item) return;

  item.rewardClaimed = !item.rewardClaimed;
  persistData(`อัปเดตสถานะของขวัญฟรีของ "${item.customerName}" เรียบร้อยแล้ว 🎁`);
  renderLoyaltyList(document.getElementById("searchLoyaltyInput")?.value);
  updateLoyaltyMetrics();
}

function openAddLoyaltyModal() {
  document.getElementById("loyaltyEditIndex").value = "-1";
  document.getElementById("loyaltyModalTitle").innerHTML = "<i class='fa-solid fa-stamp' style='color: var(--adm-pink-accent);'></i> ออกบัตรสะสมแสตมป์ใหม่ 🐾";
  document.getElementById("loyaltyCustomerName").value = "";
  document.getElementById("loyaltyContact").value = "";
  document.getElementById("loyaltyStampsCount").value = "1";
  document.getElementById("loyaltyRewardClaimed").value = "false";
  document.getElementById("loyaltyNote").value = "";
  document.getElementById("btnSaveLoyaltyModal").innerHTML = "<i class='fa-solid fa-plus'></i> ออกบัตรสะสม";
  document.getElementById("loyaltyModal").classList.add("active");
}

function openEditLoyaltyModal(idx) {
  const item = currentData.loyaltyCards[idx];
  if (!item) return;

  document.getElementById("loyaltyEditIndex").value = idx;
  document.getElementById("loyaltyModalTitle").innerHTML = "<i class='fa-solid fa-pen-to-square' style='color: var(--adm-pink-accent);'></i> แก้ไขบัตรสะสมแสตมป์ ✏️";
  document.getElementById("loyaltyCustomerName").value = item.customerName || "";
  document.getElementById("loyaltyContact").value = item.contact || "";
  document.getElementById("loyaltyStampsCount").value = item.stamps || 0;
  document.getElementById("loyaltyRewardClaimed").value = item.rewardClaimed ? "true" : "false";
  document.getElementById("loyaltyNote").value = item.note || "";
  document.getElementById("btnSaveLoyaltyModal").innerHTML = "<i class='fa-solid fa-floppy-disk'></i> บันทึกบัตรสะสม";
  document.getElementById("loyaltyModal").classList.add("active");
}

function closeLoyaltyModal() {
  const modal = document.getElementById("loyaltyModal");
  if (modal) modal.classList.remove("active");
}

function saveLoyaltyModal() {
  const editIdx = parseInt(document.getElementById("loyaltyEditIndex").value, 10);
  const name = document.getElementById("loyaltyCustomerName").value.trim() || "คุณลูกค้า";
  const contact = document.getElementById("loyaltyContact").value.trim();
  const stamps = Math.min(10, Math.max(0, parseInt(document.getElementById("loyaltyStampsCount").value, 10) || 0));
  const rewardClaimed = document.getElementById("loyaltyRewardClaimed").value === "true";
  const note = document.getElementById("loyaltyNote").value.trim();
  const todayStr = new Date().toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });

  const cardObj = {
    id: editIdx >= 0 && currentData.loyaltyCards[editIdx]?.id ? currentData.loyaltyCards[editIdx].id : `card-${Date.now()}`,
    customerName: name,
    contact,
    stamps,
    rewardClaimed,
    note,
    updatedAt: todayStr
  };

  if (!currentData.loyaltyCards) currentData.loyaltyCards = [];

  if (editIdx >= 0) {
    currentData.loyaltyCards[editIdx] = cardObj;
    persistData(`แก้ไขข้อมูลบัตรสะสมของ "${name}" เรียบร้อยแล้วค่ะ! 🐾`);
  } else {
    currentData.loyaltyCards.unshift(cardObj);
    persistData(`ออกบัตรสะสมแสตมป์ใหม่ให้ "${name}" เรียบร้อยแล้วค่ะ! 🐾✨`);
  }

  closeLoyaltyModal();
  renderLoyaltyList(document.getElementById("searchLoyaltyInput")?.value);
  updateLoyaltyMetrics();
}

function deleteLoyaltyCard(idx) {
  const item = currentData.loyaltyCards[idx];
  const name = item ? item.customerName : "บัตรนี้";
  if (confirm(`ต้องการลบบัตรสะสมแสตมป์ของ "${name}" ใช่หรือไม่?`)) {
    currentData.loyaltyCards.splice(idx, 1);
    persistData(`ลบบัตรสะสมแสตมป์เรียบร้อยแล้ว`);
    renderLoyaltyList(document.getElementById("searchLoyaltyInput")?.value);
    updateLoyaltyMetrics();
  }
}

function quickStampFromQueue(clientName) {
  if (!currentData.loyaltyCards) currentData.loyaltyCards = [];
  
  // Find customer by name
  let card = currentData.loyaltyCards.find(c => c.customerName.toLowerCase() === clientName.toLowerCase());
  if (card) {
    const idx = currentData.loyaltyCards.indexOf(card);
    addStampToCustomer(idx);
  } else {
    // Auto-create loyalty card for this customer
    const todayStr = new Date().toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
    const newCard = {
      id: `card-${Date.now()}`,
      customerName: clientName,
      contact: clientName,
      stamps: 1,
      rewardClaimed: false,
      note: "สร้างอัตโนมัติจากคิวงาน",
      updatedAt: todayStr
    };
    currentData.loyaltyCards.unshift(newCard);
    persistData(`สร้างบัตรสะสมและประทับตราดวงที่ 1 ให้ "${clientName}" เรียบร้อยแล้วค่ะ! 🐾`);
    renderLoyaltyList();
    updateLoyaltyMetrics();
  }
}

/* --------------------------------------------------------------------
   9. Data Persistence, Export & Reset
   -------------------------------------------------------------------- */
function persistData(msg) {
  const saved = window.DataManager && window.DataManager.save(currentData);
  const badge = document.querySelector(".admin-sync-live-badge");
  if (badge) {
    badge.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="color: #4CAF50;"></i> <span>กำลังซิงก์อัตโนมัติ...</span>';
  }
  if (window.DataManager && typeof window.DataManager.saveToCloud === "function") {
    window.DataManager.saveToCloud(currentData).then(ok => {
      if (badge) {
        badge.innerHTML = '<span class="sync-dot-live"></span> <span>ซิงก์คลาวด์อัตโนมัติ (Live)</span>';
      }
    });
  }
  showAdminToast(saved ? msg : "บันทึกไม่สำเร็จ พื้นที่จัดเก็บอาจเต็มหรือถูกปิดใช้งาน");
}

function showAdminToast(msg) {
  let toast = document.getElementById("admToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "admToast";
    toast.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: #4A332D;
      color: #FFF;
      padding: 12px 24px;
      border-radius: 9999px;
      border: 2px solid #FFB7C5;
      font-size: 0.92rem;
      font-weight: 600;
      box-shadow: 0 10px 30px rgba(0,0,0,0.25);
      z-index: 9999;
      transform: translateY(100px);
      opacity: 0;
      transition: all 0.3s ease;
    `;
    document.body.appendChild(toast);
  }

  toast.textContent = `🌸 ${msg}`;
  toast.style.transform = "translateY(0)";
  toast.style.opacity = "1";

  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.style.transform = "translateY(100px)";
    toast.style.opacity = "0";
  }, 3000);
}

// Download data.js code
function downloadDataJs() {
  const jsonStr = JSON.stringify(currentData, null, 2);
  const fileContent = `/**
 * ====================================================================
 * Allensama Café - Configuration & Data Store (Exported)
 * ร้านรับวาดภาพคอมมิชชั่น Allensama โดย อัลเลนซัง (แบมแบม)
 * อัปเดตล่าสุด: ${new Date().toLocaleString("th-TH")}
 * ====================================================================
 */

const ALLENSAMA_CONFIG = ${jsonStr};

// Data Manager helper for LocalStorage Sync & Admin Backoffice
const DataManager = {
  STORAGE_KEY: "ALLENSAMA_DATA_STORE",

  get() {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        return { ...ALLENSAMA_CONFIG, ...parsed };
      }
    } catch (e) {
      console.warn("Could not read localStorage, fallback to default", e);
    }
    return ALLENSAMA_CONFIG;
  },

  save(data) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
      window.ALLENSAMA_CONFIG = data;
      return true;
    } catch (e) {
      console.error("Could not save to localStorage", e);
      return false;
    }
  },

  reset() {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      window.ALLENSAMA_CONFIG = JSON.parse(JSON.stringify(ALLENSAMA_CONFIG));
      return true;
    } catch (e) {
      return false;
    }
  }
};

// Escape untrusted values before inserting them into HTML templates.
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>\"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\\"": "&quot;", "'": "&#39;"
  })[char]);
}

// Initialize window config with saved data if available
if (typeof window !== "undefined") {
  window.DEFAULT_ALLENSAMA_CONFIG = ALLENSAMA_CONFIG;
  window.DataManager = DataManager;
  window.escapeHTML = escapeHTML;
  window.ALLENSAMA_CONFIG = DataManager.get();
}
`;

  const blob = new Blob([fileContent], { type: "text/javascript;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "data.js";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showAdminToast("ดาวน์โหลดไฟล์ data.js สำเร็จ! นำไปวางทับที่ js/data.js เพื่อเผยแพร่สดได้เลยค่ะ");
}

function copyJsonData() {
  const jsonStr = JSON.stringify(currentData, null, 2);
  navigator.clipboard.writeText(jsonStr).then(() => {
    showAdminToast("คัดลอกข้อมูล JSON ไปยังคลิปบอร์ดแล้วค่ะ!");
  });
}

function resetDataToDefault() {
  if (confirm("ต้องการรีเซ็ตข้อมูลทั้งหมดกลับเป็นค่าเริ่มต้นหรือไม่? (การแก้ไขทั้งหมดจะถูกยกเลิก)")) {
    if (window.DataManager) {
      window.DataManager.reset();
    }
    showAdminToast("รีเซ็ตข้อมูลเป็นค่าเริ่มต้นเรียบร้อยแล้ว");
    setTimeout(() => window.location.reload(), 500);
  }
}

async function changeAdminPin() {
  const inputOld = document.getElementById("inputOldPin");
  const inputNew = document.getElementById("inputNewPin");
  const inputConfirm = document.getElementById("inputConfirmPin");

  let oldPin = "";
  let newPin = "";

  if (inputOld && inputNew && inputConfirm) {
    oldPin = normalizePinString(inputOld.value);
    newPin = normalizePinString(inputNew.value);
    const confirmPin = normalizePinString(inputConfirm.value);

    if (!oldPin) {
      alert("กรุณากรอกรหัส PIN ปัจจุบันค่ะ");
      inputOld.focus();
      return;
    }
    if (!newPin || !/^\d{4,8}$/.test(newPin)) {
      alert("รหัส PIN ใหม่ต้องเป็นตัวเลขความยาว 4–8 หลักค่ะ");
      inputNew.focus();
      return;
    }
    if (newPin !== confirmPin) {
      alert("รหัส PIN ใหม่และยืนยันรหัส PIN ไม่ตรงกันค่ะ กรุณาตรวจสอบอีกครั้ง");
      inputConfirm.focus();
      return;
    }
  } else {
    const oldPinRaw = prompt("กรุณากรอกรหัส PIN เดิม:");
    if (!oldPinRaw) return;
    oldPin = normalizePinString(oldPinRaw);

    const newPinRaw = prompt("กรุณากรอกรหัส PIN ใหม่ (ตัวเลข 4-8 หลัก):");
    if (!newPinRaw) return;
    newPin = normalizePinString(newPinRaw);

    if (!/^\d{4,8}$/.test(newPin)) {
      alert("กรุณากรอกรหัส PIN ใหม่เป็นตัวเลข 4–8 หลักค่ะ");
      return;
    }
  }

  const token = safeSessionGet("ALLENSAMA_ADMIN_TOKEN");
  if (!token) {
    alert("ไม่พบข้อมูลเซสชัน กรุณาเข้าสู่ระบบใหม่อีกครั้งค่ะ");
    handleAdminLogout();
    return;
  }

  try {
    const res = await fetch("/api/auth/change-pin", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token
      },
      body: JSON.stringify({ oldPin, newPin })
    });
    const data = await res.json().catch(() => ({}));

    if (res.ok && data.success) {
      if (inputOld) inputOld.value = "";
      if (inputNew) inputNew.value = "";
      if (inputConfirm) inputConfirm.value = "";
      showAdminToast(data.message || "เปลี่ยนรหัส PIN สำเร็จเรียบร้อยแล้วค่ะ! 🔑");
      alert(data.message || "เปลี่ยนรหัส PIN สำเร็จเรียบร้อยแล้วค่ะ! 🔑");
    } else {
      alert(data.message || "เปลี่ยนรหัส PIN ไม่สำเร็จ กรุณาตรวจสอบรหัสเดิมอีกครั้งค่ะ");
    }
  } catch (err) {
    alert("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้งค่ะ");
  }
}

/* --------------------------------------------------------------------
   9. Global Event Listeners
   -------------------------------------------------------------------- */
/* --------------------------------------------------------------------
   Smart Image Optimization, Compression & Drag-Drop Uploader
   -------------------------------------------------------------------- */
/**
 * Smart Client-Side Image Compression using Canvas
 * Scales down large camera/phone/art uploads (to max 1200px)
 * Optimizes to WebP or JPEG with quality 0.82
 * Preserves transparency for PNG/WebP
 * Shrinks file size by 90-98% (e.g. 5MB -> ~90KB) so browser storage never overflows!
 */
function compressImage(file, maxDimension = 650, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file) {
      return reject(new Error("ไม่พบไฟล์"));
    }

    // Pass SVG straight through without rasterizing
    if (file.type === "image/svg+xml") {
      const reader = new FileReader();
      reader.onload = (e) => {
        const kb = Math.round(file.size / 1024);
        resolve({
          dataUrl: e.target.result,
          originalKB: kb,
          compressedKB: kb,
          savingsPercent: 0,
          width: "SVG",
          height: "SVG"
        });
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
      return;
    }

    if (!file.type || !file.type.startsWith("image/")) {
      return reject(new Error("กรุณาเลือกไฟล์ที่เป็นรูปภาพเท่านั้นค่ะ (JPG, PNG, WebP)"));
    }

    const reader = new FileReader();
    reader.onerror = (err) => reject(err);
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error("ไม่สามารถเปิดไฟล์รูปภาพนี้ได้"));
      img.onload = () => {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        // Downscale proportionally if larger than maxDimension
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");

        // High quality bicubic filtering
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        // Preserve alpha channel if PNG or WebP
        const isTransparentType = file.type === "image/png" || file.type === "image/webp";
        let dataUrl = "";

        try {
          dataUrl = canvas.toDataURL("image/webp", quality);
          // If browser doesn't support WebP or returned raw PNG, fallback to high-efficiency JPEG
          if (!dataUrl.startsWith("data:image/webp")) {
            const jpgCanvas = document.createElement("canvas");
            jpgCanvas.width = width;
            jpgCanvas.height = height;
            const jctx = jpgCanvas.getContext("2d");
            jctx.fillStyle = "#FFFFFF";
            jctx.fillRect(0, 0, width, height);
            jctx.drawImage(canvas, 0, 0);
            dataUrl = jpgCanvas.toDataURL("image/jpeg", quality);
          }
        } catch (err) {
          const jpgCanvas = document.createElement("canvas");
          jpgCanvas.width = width;
          jpgCanvas.height = height;
          const jctx = jpgCanvas.getContext("2d");
          jctx.fillStyle = "#FFFFFF";
          jctx.fillRect(0, 0, width, height);
          jctx.drawImage(canvas, 0, 0);
          dataUrl = jpgCanvas.toDataURL("image/jpeg", quality);
        }

        const originalKB = Math.max(1, Math.round(file.size / 1024));
        const compressedKB = Math.max(1, Math.round((dataUrl.length * 3 / 4) / 1024));
        const savingsPercent = Math.max(0, Math.round(((originalKB - compressedKB) / originalKB) * 100));

        resolve({
          dataUrl,
          originalKB,
          compressedKB,
          savingsPercent,
          width,
          height
        });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Binds Dropzone (click & drag-and-drop), File Input, URL input, and Live Preview
 */
function setupAdvancedImageUploader({
  dropZoneId,
  fileInputId,
  previewImgId,
  urlInputId,
  badgeStatusId,
  defaultImg,
  resetBtnId,
  successToastMsg,
  maxDimension = 650,
  quality = 0.78
}) {
  const dropZone = document.getElementById(dropZoneId);
  const fileInput = document.getElementById(fileInputId);
  const previewImg = document.getElementById(previewImgId);
  const urlInput = document.getElementById(urlInputId);
  const badgeStatus = document.getElementById(badgeStatusId);
  const resetBtn = document.getElementById(resetBtnId);

  if (!previewImg || !urlInput) return null;

  const showCompressBadge = (originalKB, compressedKB, savings) => {
    if (!badgeStatus) return;
    badgeStatus.className = "adm-compress-badge";
    badgeStatus.innerHTML = `<i class="fa-solid fa-bolt"></i> บีบอัดอัตโนมัติ: ${compressedKB} KB (ลดลง ${savings}% จาก ${originalKB} KB)`;
    badgeStatus.style.display = "inline-flex";
  };

  const showLoadingBadge = () => {
    if (!badgeStatus) return;
    badgeStatus.className = "adm-compress-badge loading";
    badgeStatus.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> กำลังบีบอัดรูปภาพให้เบา & คมชัด...`;
    badgeStatus.style.display = "inline-flex";
  };

  const processFile = async (file) => {
    if (!file) return;
    showLoadingBadge();
    try {
      const res = await compressImage(file, maxDimension, quality);
      previewImg.dataset.uploadedBase64 = res.dataUrl;
      previewImg.src = res.dataUrl;
      urlInput.value = `[รูปภาพบีบอัดแล้ว (${res.compressedKB} KB)]`;
      if (urlInputId === "shopMascotUrl") {
        updateAllAdminMascotIcons(res.dataUrl);
        if (!currentData.shop) currentData.shop = {};
        currentData.shop.mascotImage = res.dataUrl;
        persistData("อัปโหลดและบันทึกรูปมาสคอตใหม่เรียบร้อยแล้วค่ะ! 🐾✨");
      } else {
        showAdminToast(`${successToastMsg} (${res.compressedKB} KB ✨)`);
      }
      showCompressBadge(res.originalKB, res.compressedKB, res.savingsPercent);
    } catch (err) {
      console.error("Compression error:", err);
      if (badgeStatus) badgeStatus.style.display = "none";
      alert(err.message || "เกิดข้อผิดพลาดในการโหลดรูปภาพ กรุณาลองใหม่อีกครั้งค่ะ");
    }
  };

  // 1. File Input Change
  if (fileInput) {
    fileInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        processFile(file);
        fileInput.value = "";
      }
    });
  }

  // 2. DropZone Click to browse & Drag-and-Drop
  if (dropZone && fileInput) {
    dropZone.addEventListener("click", (e) => {
      if (e.target.closest("label") || e.target.closest("button") || e.target.tagName === "INPUT") return;
      fileInput.click();
    });

    ["dragenter", "dragover"].forEach((eventName) => {
      dropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.add("drag-over");
      });
    });

    ["dragleave", "drop"].forEach((eventName) => {
      dropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove("drag-over");
      });
    });

    dropZone.addEventListener("drop", (e) => {
      const dt = e.dataTransfer;
      const file = dt && dt.files && dt.files[0];
      if (file) {
        processFile(file);
      }
    });
  }

  // 3. URL Input listener (Pinterest / external URLs)
  urlInput.addEventListener("input", (e) => {
    previewImg.dataset.uploadedBase64 = "";
    const val = e.target.value.trim();
    if (!val) {
      previewImg.src = defaultImg;
      if (badgeStatus) badgeStatus.style.display = "none";
      return;
    }

    if (val.includes("pinterest.com/pin/") && !val.includes("i.pinimg.com")) {
      showAdminToast("💡 เคล็ดลับ: รูปจาก Pinterest ให้คลิกขวาที่รูปแล้วเลือก 'คัดลอกที่อยู่รูปภาพ' (Copy image address) ค่ะ");
    }

    previewImg.src = val;
    if (urlInputId === "shopMascotUrl") {
      updateAllAdminMascotIcons(val || defaultImg);
    }
    if (badgeStatus && !val.startsWith("data:image")) {
      badgeStatus.className = "adm-compress-badge";
      badgeStatus.innerHTML = `<i class="fa-solid fa-link"></i> ลิงก์รูปภาพภายนอก (Direct URL)`;
      badgeStatus.style.display = "inline-flex";
    }
  });

  // 4. Reset button
  if (resetBtn) {
    resetBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      previewImg.dataset.uploadedBase64 = "";
      urlInput.value = defaultImg;
      previewImg.src = defaultImg;
      if (urlInputId === "shopMascotUrl") {
        updateAllAdminMascotIcons(defaultImg);
        if (!currentData.shop) currentData.shop = {};
        currentData.shop.mascotImage = defaultImg;
        persistData("รีเซ็ตรูปมาสคอตเป็นค่าเริ่มต้นและบันทึกแล้วค่ะ 🐾");
      }
      if (fileInput) fileInput.value = "";
      if (badgeStatus) badgeStatus.style.display = "none";
      showAdminToast("รีเซ็ตรูปภาพเป็นค่าเริ่มต้นแล้วค่ะ");
    });
  }

  return { processFile };
}

// Global Clipboard Paste (Ctrl+V) handler for active modal/tab
window.addEventListener("paste", (e) => {
  const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
  if (activeTag === "textarea" || (activeTag === "input" && document.activeElement.type === "text")) {
    // If the user is actively focused on a text box and pasting text, don't hijack unless it has an image
    const items = e.clipboardData && e.clipboardData.items;
    let hasImage = false;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.startsWith("image/")) {
          hasImage = true;
          break;
        }
      }
    }
    if (!hasImage) return;
  }

  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;

  let imageFile = null;
  for (let i = 0; i < items.length; i++) {
    if (items[i].type && items[i].type.startsWith("image/")) {
      imageFile = items[i].getAsFile();
      break;
    }
  }

  if (!imageFile) return;

  const galModal = document.getElementById("galleryModal");
  const menuModal = document.getElementById("menuModal");
  const isGalOpen = galModal && galModal.classList.contains("active");
  const isMenuOpen = menuModal && menuModal.classList.contains("active");

  if (isGalOpen && window._galUploader) {
    e.preventDefault();
    window._galUploader.processFile(imageFile);
    return;
  }

  if (isMenuOpen && window._menuUploader) {
    e.preventDefault();
    window._menuUploader.processFile(imageFile);
    return;
  }

  const activeTab = document.querySelector(".tab-panel.active");
  if (activeTab && activeTab.id === "tab-shop" && window._mascotUploader) {
    e.preventDefault();
    window._mascotUploader.processFile(imageFile);
  }
});

function bindGlobalEvents() {
  const btnSaveShop = document.getElementById("btnSaveShop");
  if (btnSaveShop) btnSaveShop.addEventListener("click", saveShopSettings);

  // Mascot Settings & Advanced File Upload
  const btnSaveMascot = document.getElementById("btnSaveMascot");
  if (btnSaveMascot) btnSaveMascot.addEventListener("click", saveMascotSettings);

  // Café BGM (YouTube) Events
  const btnSaveBgm = document.getElementById("btnSaveBgm");
  if (btnSaveBgm) btnSaveBgm.addEventListener("click", saveBgmSettings);

  const btnPreviewBgm = document.getElementById("btnPreviewBgm");
  if (btnPreviewBgm) btnPreviewBgm.addEventListener("click", toggleAdminBgmPreview);

  const bgmUrlInput = document.getElementById("bgmYoutubeUrl");
  if (bgmUrlInput) {
    bgmUrlInput.addEventListener("input", (e) => {
      updateBgmDetectedBadge(e.target.value);
    });
  }

  const bgmVolSlider = document.getElementById("bgmVolumeSlider");
  const bgmVolLabel = document.getElementById("bgmVolumeLabel");
  if (bgmVolSlider) {
    bgmVolSlider.addEventListener("input", (e) => {
      if (bgmVolLabel) bgmVolLabel.textContent = `${e.target.value}%`;
      if (adminPreviewPlayer && typeof adminPreviewPlayer.setVolume === "function") {
        adminPreviewPlayer.setVolume(parseInt(e.target.value, 10));
      }
    });
  }

  document.querySelectorAll(".bgm-preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const url = btn.dataset.url;
      const title = btn.dataset.title;
      if (bgmUrlInput) bgmUrlInput.value = url;
      const titleInput = document.getElementById("bgmTitleInput");
      if (titleInput && title) titleInput.value = title;
      updateBgmDetectedBadge(url);
    });
  });

  window._mascotUploader = setupAdvancedImageUploader({
    dropZoneId: "shopMascotDropZone",
    fileInputId: "shopMascotFileInput",
    previewImgId: "shopMascotImgPreview",
    urlInputId: "shopMascotUrl",
    badgeStatusId: "mascotCompressStatus",
    defaultImg: "assets/images/decor/decor-chef-cherry.png",
    resetBtnId: "btnResetMascotImg",
    successToastMsg: "อัปโหลดและบีบอัดรูปมาสคอตเรียบร้อยแล้วค่ะ! 🐾",
    maxDimension: 500,
    quality: 0.78
  });

  // Mascot Preset Buttons
  document.querySelectorAll(".mascot-preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const imgPath = btn.dataset.img;
      const mascotName = btn.dataset.name;
      const urlInput = document.getElementById("shopMascotUrl");
      const preview = document.getElementById("shopMascotImgPreview");
      const nameInput = document.getElementById("shopMascotName");
      if (urlInput) urlInput.value = imgPath;
      if (preview) preview.src = imgPath;
      if (nameInput && mascotName) nameInput.value = mascotName;
      updateAllAdminMascotIcons(imgPath);
      if (!currentData.shop) currentData.shop = {};
      currentData.shop.mascotImage = imgPath;
      if (mascotName) currentData.shop.mascotName = mascotName;
      persistData("เปลี่ยนเป็น " + mascotName + " และบันทึกเรียบร้อยแล้วค่ะ! 🐾✨");
    });
  });

  const btnSaveMenu = document.getElementById("btnSaveMenu");
  if (btnSaveMenu) btnSaveMenu.addEventListener("click", saveMenuPricing);

  // Menu Add / Edit Modal Events
  const btnOpenMenu = document.getElementById("btnOpenAddMenu");
  if (btnOpenMenu) btnOpenMenu.addEventListener("click", openAddMenuModal);

  const btnCloseMenu = document.getElementById("btnCloseMenuModal");
  if (btnCloseMenu) btnCloseMenu.addEventListener("click", closeMenuModal);

  const btnCloseMenuX = document.getElementById("btnCloseMenuModalX");
  if (btnCloseMenuX) btnCloseMenuX.addEventListener("click", closeMenuModal);

  const btnSaveMenuM = document.getElementById("btnSaveMenuModal");
  if (btnSaveMenuM) btnSaveMenuM.addEventListener("click", saveMenuModal);

  // Menu Advanced Image Uploader
  window._menuUploader = setupAdvancedImageUploader({
    dropZoneId: "menuDropZone",
    fileInputId: "menuFileInput",
    previewImgId: "menuImgPreview",
    urlInputId: "menuModalImgUrl",
    badgeStatusId: "menuCompressStatus",
    defaultImg: "assets/images/sample-chibi.svg",
    resetBtnId: "btnResetMenuImg",
    successToastMsg: "อัปโหลดและบีบอัดรูปภาพเมนูเรียบร้อยแล้วค่ะ! ☕",
    maxDimension: 650,
    quality: 0.78
  });

  // Queue Modal Events
  const btnOpenQueueModal = document.getElementById("btnOpenAddQueue");
  if (btnOpenQueueModal) btnOpenQueueModal.addEventListener("click", () => openEditQueueModal(-1));

  const btnCloseQModal = document.getElementById("btnCloseQueueModal");
  if (btnCloseQModal) btnCloseQModal.addEventListener("click", closeQueueModal);

  const btnSaveQModal = document.getElementById("btnSaveQueueModal");
  if (btnSaveQModal) btnSaveQModal.addEventListener("click", saveQueueModal);

  // Gallery Add / Edit Modal Events
  const btnOpenGal = document.getElementById("btnOpenAddGal");
  if (btnOpenGal) btnOpenGal.addEventListener("click", openAddGalleryModal);

  const btnCloseGal = document.getElementById("btnCloseGalModal");
  if (btnCloseGal) btnCloseGal.addEventListener("click", closeGalleryModal);

  const btnCloseGalX = document.getElementById("btnCloseGalModalX");
  if (btnCloseGalX) btnCloseGalX.addEventListener("click", closeGalleryModal);

  const btnSaveGal = document.getElementById("btnSaveGalModal");
  if (btnSaveGal) btnSaveGal.addEventListener("click", saveGalleryModal);

  // Gallery Advanced Image Uploader
  window._galUploader = setupAdvancedImageUploader({
    dropZoneId: "galDropZone",
    fileInputId: "galFileInput",
    previewImgId: "galImgPreview",
    urlInputId: "galUrl",
    badgeStatusId: "galCompressStatus",
    defaultImg: "assets/images/sample-chibi.svg",
    resetBtnId: "btnResetGalImg",
    successToastMsg: "อัปโหลดและบีบอัดรูปภาพผลงานเรียบร้อยแล้วค่ะ! 🎨",
    maxDimension: 650,
    quality: 0.78
  });

  // Loyalty Cards Modal Events
  const btnOpenLoyalty = document.getElementById("btnOpenAddLoyalty");
  if (btnOpenLoyalty) btnOpenLoyalty.addEventListener("click", openAddLoyaltyModal);

  const btnCloseLoyalty = document.getElementById("btnCloseLoyaltyModal");
  if (btnCloseLoyalty) btnCloseLoyalty.addEventListener("click", closeLoyaltyModal);

  const btnCloseLoyaltyX = document.getElementById("btnCloseLoyaltyModalX");
  if (btnCloseLoyaltyX) btnCloseLoyaltyX.addEventListener("click", closeLoyaltyModal);

  const btnSaveLoyalty = document.getElementById("btnSaveLoyaltyModal");
  if (btnSaveLoyalty) btnSaveLoyalty.addEventListener("click", saveLoyaltyModal);

  const searchLoyaltyIn = document.getElementById("searchLoyaltyInput");
  if (searchLoyaltyIn) {
    searchLoyaltyIn.addEventListener("input", (e) => {
      renderLoyaltyList(e.target.value.trim());
    });
  }

  const btnSyncLoyalty = document.getElementById("btnSyncQueueToLoyalty");
  if (btnSyncLoyalty) {
    btnSyncLoyalty.addEventListener("click", () => {
      syncAllQueueCustomersToLoyalty(false);
    });
  }

  const loyaltyFilterBtns = document.querySelectorAll("#loyaltyFilterGroup button");
  loyaltyFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      setLoyaltyFilter(btn.dataset.loyaltyFilter || "all");
    });
  });

  // Backup & Reset Events
  const btnExport = document.getElementById("btnExportData");
  if (btnExport) btnExport.addEventListener("click", downloadDataJs);

  const btnCopyJson = document.getElementById("btnCopyJson");
  if (btnCopyJson) btnCopyJson.addEventListener("click", copyJsonData);

  const btnReset = document.getElementById("btnResetData");
  if (btnReset) btnReset.addEventListener("click", resetDataToDefault);

  const btnPin = document.getElementById("btnChangePin");
  if (btnPin) btnPin.addEventListener("click", changeAdminPin);
}

/* --------------------------------------------------------------------
   Dreamy Sparkles Generator
   -------------------------------------------------------------------- */
function initDreamySparkles() {
  const layer = document.getElementById("dreamyGlowLayer");
  if (!layer) return;

  layer.querySelectorAll(".dreamy-sparkle").forEach((s) => s.remove());

  // Minimalist Aesthetic Floating Elements
  const symbols = ["✦", "✧", "⋆", "☕", "♡", "✨"];
  const colors = ["#D88E9B", "#EBB6BF", "#E8CFAB", "#F4E4CB", "#B4A098"];

  for (let i = 0; i < 14; i++) {
    const el = document.createElement("div");
    el.className = "dreamy-sparkle";
    el.textContent = symbols[i % symbols.length];
    el.style.left = `${4 + Math.random() * 90}%`;
    el.style.top = `${4 + Math.random() * 90}%`;
    el.style.color = colors[i % colors.length];
    el.style.fontSize = `${0.85 + Math.random() * 0.45}rem`;
    el.style.opacity = `${0.26 + Math.random() * 0.18}`;
    el.style.animationDelay = `${(i * 0.7) % 6}s`;
    el.style.animationDuration = `${8 + Math.random() * 5}s`;
    layer.appendChild(el);
  }
}

/* --------------------------------------------------------------------
   Admin Customize Controller (ปรับแต่งดีไซน์หลังบ้าน)
   -------------------------------------------------------------------- */
const ADMIN_STYLE_KEY = "ALLENSAMA_ADMIN_CUSTOM_STYLE";

const defaultAdminStyle = {
  theme: "default",
  glow: "medium",
  sparkles: true,
  opacity: 92,
  blur: 16,
  adminName: "Allen",
  adminRole: "อัลเลนซัง (Admin)",
  greeting: "ยินดีต้อนรับกลับค่ะ อัลเลนซัง ตรวจสอบสถิติและอัปเดตสถานะร้านค้าได้ที่นี่"
};

let currentAdminStyle = { ...defaultAdminStyle };

function initAdminCustomizer() {
  // 1. Load saved style from localStorage
  try {
    const saved = localStorage.getItem(ADMIN_STYLE_KEY);
    if (saved) {
      currentAdminStyle = { ...defaultAdminStyle, ...JSON.parse(saved) };
      if (currentAdminStyle.greeting && currentAdminStyle.greeting.includes("นะคะ")) {
        currentAdminStyle.greeting = defaultAdminStyle.greeting;
      }
      currentAdminStyle.sparkles = true;
    }
  } catch (e) {
    console.warn("Could not read admin style", e);
  }

  // 2. Apply style to DOM
  applyAdminStyle(currentAdminStyle);

  // 3. Populate Form Controls in Tab
  populateCustomizerForm();

  // 4. Bind Customizer Events
  bindCustomizerEvents();
}

function applyAdminStyle(style) {
  // Apply theme dataset
  if (style.theme && style.theme !== "default") {
    document.body.setAttribute("data-theme", style.theme);
  } else {
    document.body.removeAttribute("data-theme");
  }

  // Apply glow intensity dataset
  document.body.setAttribute("data-glow", style.glow || "high");

  // Apply Sparkles
  const sparkles = document.querySelectorAll(".dreamy-sparkle");
  sparkles.forEach((s) => {
    s.style.display = style.sparkles ? "block" : "none";
  });

  // Apply Glass Opacity & Blur Custom Properties
  const opacityVal = (style.opacity || 84) / 100;
  document.documentElement.style.setProperty("--adm-glass-bg", `rgba(255, 255, 255, ${opacityVal})`);
  document.documentElement.style.setProperty("--adm-glass-blur", `${style.blur || 20}px`);

  // Keep mascot icon updated in sidebar & preview
  if (currentData && currentData.shop && currentData.shop.mascotImage) {
    updateAllAdminMascotIcons(currentData.shop.mascotImage);
  }

  // Apply Profile Info to Sidebar
  const brandH2 = document.querySelector(".admin-brand-text h2");
  if (brandH2 && style.adminName) {
    brandH2.textContent = `${style.adminName}sama`;
  }

  const roleBadge = document.querySelector(".admin-badge-role");
  if (roleBadge && style.adminRole) {
    roleBadge.innerHTML = `<i class="fa-solid fa-crown"></i> ${escapeHTML(style.adminRole)}`;
  }

  // Apply Greeting
  const greetingP = document.querySelector("#tab-overview .admin-title-group p");
  if (greetingP && style.greeting) {
    greetingP.textContent = style.greeting;
  }
}

function populateCustomizerForm() {
  // Theme swatches active state
  document.querySelectorAll(".theme-swatch-item").forEach((item) => {
    if (item.dataset.themeVal === currentAdminStyle.theme) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });

  // Glow buttons active state
  document.querySelectorAll(".glow-btn-chip").forEach((btn) => {
    if (btn.dataset.glowVal === currentAdminStyle.glow) {
      btn.classList.add("active");
    } else {
      btn.classList.remove("active");
    }
  });

  // Toggle Sparkles
  const toggleSparkles = document.getElementById("toggleSparkles");
  if (toggleSparkles) toggleSparkles.checked = currentAdminStyle.sparkles;

  // Sliders
  const sliderOpacity = document.getElementById("sliderGlassOpacity");
  const valOpacity = document.getElementById("valGlassOpacity");
  if (sliderOpacity) {
    sliderOpacity.value = currentAdminStyle.opacity;
    if (valOpacity) valOpacity.textContent = `${currentAdminStyle.opacity}%`;
  }

  const sliderBlur = document.getElementById("sliderGlassBlur");
  const valBlur = document.getElementById("valGlassBlur");
  if (sliderBlur) {
    sliderBlur.value = currentAdminStyle.blur;
    if (valBlur) valBlur.textContent = `${currentAdminStyle.blur}px`;
  }

  // Profile Inputs
  const inputName = document.getElementById("customAdminName");
  if (inputName) inputName.value = currentAdminStyle.adminName;

  const inputRole = document.getElementById("customAdminRole");
  if (inputRole) inputRole.value = currentAdminStyle.adminRole;

  const inputGreeting = document.getElementById("customDashboardGreeting");
  if (inputGreeting) inputGreeting.value = currentAdminStyle.greeting;

  // Live preview box
  updateLivePreviewBox();
}

function updateLivePreviewBox() {
  const pName = document.getElementById("previewBrandName");
  const pRole = document.getElementById("previewBrandRole");

  if (pName) pName.textContent = `${currentAdminStyle.adminName}sama`;
  if (pRole) pRole.innerHTML = `<i class="fa-solid fa-crown"></i> ${escapeHTML(currentAdminStyle.adminRole)}`;
}

function bindCustomizerEvents() {
  // 1. Theme Swatches Click
  document.querySelectorAll(".theme-swatch-item").forEach((item) => {
    item.addEventListener("click", () => {
      document.querySelectorAll(".theme-swatch-item").forEach((i) => i.classList.remove("active"));
      item.classList.add("active");

      currentAdminStyle.theme = item.dataset.themeVal;
      localStorage.setItem("ALLENSAMA_ACTIVE_THEME", currentAdminStyle.theme || "default");
      applyAdminStyle(currentAdminStyle);
    });
  });

  // 2. Glow Intensity Buttons Click
  document.querySelectorAll(".glow-btn-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".glow-btn-chip").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      currentAdminStyle.glow = btn.dataset.glowVal;
      applyAdminStyle(currentAdminStyle);
    });
  });

  // 3. Sparkles Checkbox
  const toggleSparkles = document.getElementById("toggleSparkles");
  if (toggleSparkles) {
    toggleSparkles.addEventListener("change", (e) => {
      currentAdminStyle.sparkles = e.target.checked;
      applyAdminStyle(currentAdminStyle);
    });
  }

  // 4. Sliders
  const sliderOpacity = document.getElementById("sliderGlassOpacity");
  const valOpacity = document.getElementById("valGlassOpacity");
  if (sliderOpacity) {
    sliderOpacity.addEventListener("input", (e) => {
      currentAdminStyle.opacity = parseInt(e.target.value, 10);
      if (valOpacity) valOpacity.textContent = `${currentAdminStyle.opacity}%`;
      applyAdminStyle(currentAdminStyle);
    });
  }

  const sliderBlur = document.getElementById("sliderGlassBlur");
  const valBlur = document.getElementById("valGlassBlur");
  if (sliderBlur) {
    sliderBlur.addEventListener("input", (e) => {
      currentAdminStyle.blur = parseInt(e.target.value, 10);
      if (valBlur) valBlur.textContent = `${currentAdminStyle.blur}px`;
      applyAdminStyle(currentAdminStyle);
    });
  }

  // 5. Profile Inputs Real-time typing
  const inputName = document.getElementById("customAdminName");
  if (inputName) {
    inputName.addEventListener("input", (e) => {
      currentAdminStyle.adminName = e.target.value.trim() || "Allen";
      applyAdminStyle(currentAdminStyle);
      updateLivePreviewBox();
    });
  }

  const inputRole = document.getElementById("customAdminRole");
  if (inputRole) {
    inputRole.addEventListener("input", (e) => {
      currentAdminStyle.adminRole = e.target.value.trim() || "อัลเลนซัง (Admin)";
      applyAdminStyle(currentAdminStyle);
      updateLivePreviewBox();
    });
  }

  const inputGreeting = document.getElementById("customDashboardGreeting");
  if (inputGreeting) {
    inputGreeting.addEventListener("input", (e) => {
      currentAdminStyle.greeting = e.target.value.trim();
      applyAdminStyle(currentAdminStyle);
    });
  }

  // 6. Secure Change PIN Button
  const btnSavePinSec = document.getElementById("btnSavePinSecure");
  if (btnSavePinSec) {
    btnSavePinSec.addEventListener("click", changeAdminPin);
  }

  // 7. Save Admin Styles Button
  const btnSaveStyle = document.getElementById("btnSaveAdminStyle");
  if (btnSaveStyle) {
    btnSaveStyle.addEventListener("click", () => {
      localStorage.setItem(ADMIN_STYLE_KEY, JSON.stringify(currentAdminStyle));
      localStorage.setItem("ALLENSAMA_ACTIVE_THEME", currentAdminStyle.theme || "default");
      showAdminToast("บันทึกสไตล์หน้าหลังบ้านเรียบร้อยแล้วค่ะ! 🎨✨");
    });
  }

  // 8. Reset Admin Styles Button
  const btnResetStyle = document.getElementById("btnResetAdminStyle");
  if (btnResetStyle) {
    btnResetStyle.addEventListener("click", () => {
      if (confirm("ต้องการคืนค่าดีไซน์หลังบ้านเป็นค่าเริ่มต้นใช่หรือไม่?")) {
        localStorage.removeItem(ADMIN_STYLE_KEY);
        localStorage.removeItem("ALLENSAMA_ACTIVE_THEME");
        currentAdminStyle = { ...defaultAdminStyle };
        applyAdminStyle(currentAdminStyle);
        populateCustomizerForm();
        showAdminToast("คืนค่าสไตล์หลังบ้านเป็นค่าเริ่มต้นเรียบร้อยแล้ว");
      }
    });
  }
}

// Make functions accessible from onclick HTML attributes
window.cycleQueueStatus = cycleQueueStatus;
window.deleteQueueItem = deleteQueueItem;
window.openEditQueueModal = openEditQueueModal;
window.deleteGalleryItem = deleteGalleryItem;
window.openEditGalleryModal = openEditGalleryModal;
window.openAddGalleryModal = openAddGalleryModal;
window.deleteMenuItem = deleteMenuItem;
window.openEditMenuModal = openEditMenuModal;
window.openAddMenuModal = openAddMenuModal;
window.addStampToCustomer = addStampToCustomer;
window.removeStampFromCustomer = removeStampFromCustomer;
window.toggleRewardClaimed = toggleRewardClaimed;
window.openEditLoyaltyModal = openEditLoyaltyModal;
window.openAddLoyaltyModal = openAddLoyaltyModal;
window.deleteLoyaltyCard = deleteLoyaltyCard;
window.quickStampFromQueue = quickStampFromQueue;
window.setCustomerStamps = setCustomerStamps;
window.syncAllQueueCustomersToLoyalty = syncAllQueueCustomersToLoyalty;
window.setLoyaltyFilter = setLoyaltyFilter;
