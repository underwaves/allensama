/**
 * ====================================================================
 * Allensama - Main Application Controller
 * Cute Pastel Café Art Commission Platform
 * ====================================================================
 */

// Sound Manager using Web Audio API (Zero external audio files needed)
class SoundManager {
  constructor() {
    this.audioCtx = null;
    this.soundEnabled = true;
    this.initSoundToggle();
  }

  ensureContext() {
    if (!this.audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.audioCtx = new AudioContext();
      }
    }
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      this.audioCtx.resume();
    }
  }

  initSoundToggle() {
    const btn = document.getElementById("soundToggleBtn");
    if (!btn) return;

    btn.addEventListener("click", () => {
      this.soundEnabled = !this.soundEnabled;
      btn.innerHTML = this.soundEnabled
        ? '<i class="fa-solid fa-volume-high"></i>'
        : '<i class="fa-solid fa-volume-xmark"></i>';
      btn.setAttribute("title", this.soundEnabled ? "ปิดเสียงเอฟเฟกต์" : "เปิดเสียงเอฟเฟกต์");
      showToast(this.soundEnabled ? "เปิดเสียงเอฟเฟกต์แล้วค่ะ 🔔" : "ปิดเสียงเอฟเฟกต์แล้วค่ะ 🔕");
    });
  }

  playClick() {
    if (!this.soundEnabled) return;
    this.ensureContext();
    if (!this.audioCtx) return;

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(580, this.audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, this.audioCtx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.08, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start();
    osc.stop(this.audioCtx.currentTime + 0.09);
  }

  playPop() {
    if (!this.soundEnabled) return;
    this.ensureContext();
    if (!this.audioCtx) return;

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(420, this.audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1100, this.audioCtx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.12, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start();
    osc.stop(this.audioCtx.currentTime + 0.13);
  }

  playCuteMeow() {
    if (!this.soundEnabled) return;
    this.ensureContext();
    if (!this.audioCtx) return;

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    osc.type = "sine";
    const now = this.audioCtx.currentTime;
    osc.frequency.setValueAtTime(750, now);
    osc.frequency.linearRampToValueAtTime(1150, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.28);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);

    osc.start();
    osc.stop(now + 0.32);
  }

  playDoorChime() {
    if (!this.soundEnabled) return;
    this.ensureContext();
    if (!this.audioCtx) return;

    const chimeFreqs = [1046.5, 1318.51, 1567.98, 2093.0]; // C6, E6, G6, C7 (Harmonic Cafe Bell)
    const now = this.audioCtx.currentTime;

    chimeFreqs.forEach((freq, i) => {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.07);

      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.12, now + i * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.6);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.65);
    });
  }
}

// Toast notification helper
function showToast(message) {
  let toast = document.getElementById("toastMsg");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toastMsg";
    toast.className = "toast-msg";
    document.body.appendChild(toast);
  }

  toast.innerHTML = `<i class="fa-solid fa-mug-hot" style="color: var(--c-pink-deep);"></i> <span>${escapeHTML(message)}</span>`;
  toast.classList.add("show");

  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3200);
}

// Main App Initialization
document.addEventListener("DOMContentLoaded", () => {
  window.soundManager = new SoundManager();

  // 0. Apply Dynamic Shop Settings
  applyDynamicShopSettings();

  // 1. Instant Smooth Preloader Dismiss
  const preloader = document.getElementById("preloader");
  if (preloader) {
    preloader.addEventListener("click", () => {
      if (window.cafeBgm && typeof window.cafeBgm.play === "function") {
        window.cafeBgm.play();
      }
    }, { once: true });

    requestAnimationFrame(() => {
      preloader.classList.add("fade-out");
      if (window.cafeBgm && typeof window.cafeBgm.play === "function") {
        window.cafeBgm.play();
      }
      setTimeout(() => {
        try { preloader.remove(); } catch (e) {}
      }, 350);
    });
  }

  // 2. Render Commission Menu from Data
  renderCommissionMenu();

  // 3. Render Workflow & Terms from Data
  renderWorkflowAndTerms();

  // 4. Setup Brief Generator
  initBriefGenerator();

  // 5. Setup Floating Café Particles
  initFloatingDecor();

  // 6. Navigation & Scroll Tracking
  initNavigation();

  // 7. Scroll Reveal Animations (IntersectionObserver)
  initScrollReveal();

  // 8. Live Sync with Admin Panel (Auto-updates without page refresh)
  window.addEventListener("storage", (e) => {
    if (e.key === "ALLENSAMA_DATA_STORE" || e.key === "ALLENSAMA_ACTIVE_THEME") {
      applyDynamicShopSettings();
      renderCommissionMenu();
      if (window.mascotController && typeof window.mascotController.init === "function") {
        window.mascotController.init();
      }
      if (window.galleryController && typeof window.galleryController.init === "function") {
        window.galleryController.init();
      }
      if (window.queueController && typeof window.queueController.init === "function") {
        window.queueController.init();
      }
      if (typeof renderStorefrontLoyaltyCard === "function") {
        renderStorefrontLoyaltyCard("");
      }
    }
  });

  window.addEventListener("allensama-data-updated", () => {
    applyDynamicShopSettings();
    renderCommissionMenu();
    if (window.mascotController && typeof window.mascotController.init === "function") {
      window.mascotController.init();
    }
    if (window.galleryController && typeof window.galleryController.init === "function") {
      window.galleryController.init();
    }
    if (window.queueController && typeof window.queueController.init === "function") {
      window.queueController.init();
    }
    if (typeof renderStorefrontLoyaltyCard === "function") {
      renderStorefrontLoyaltyCard("");
    }
  });

  // 8. Global button click sounds
  document.querySelectorAll(".btn, .nav-link, .social-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.soundManager.playClick();
    });
  });

  // 9. Café Bell Door Chime
  const bellBadge = document.getElementById("cafeBellBadge");
  if (bellBadge) {
    bellBadge.addEventListener("click", () => {
      bellBadge.classList.add("bell-ring");
      window.soundManager.playDoorChime();
      if (window.cafeBgm && !window.cafeBgm.isPlaying) {
        window.cafeBgm.play();
      }
      showToast("กริ๊ง ๆ! ยินดีต้อนรับสู่ Allensama Café ค่า ♡ ☕");
      setTimeout(() => bellBadge.classList.remove("bell-ring"), 800);
    });
  }

  // 10. Auto-Sync with Cloudflare KV in background (Continuous Live Sync)
  const syncStorefrontData = () => {
    if (window.DataManager && typeof window.DataManager.syncFromCloud === "function") {
      window.DataManager.syncFromCloud(() => {
        applyDynamicShopSettings();
        renderCommissionMenu();
        if (window.cafeBgm && typeof window.cafeBgm.reloadConfig === "function") {
          window.cafeBgm.reloadConfig();
        }
        if (window.mascotController && typeof window.mascotController.init === "function") {
          window.mascotController.init();
        }
        if (window.galleryController && typeof window.galleryController.init === "function") {
          window.galleryController.init();
        }
        if (window.queueController && typeof window.queueController.init === "function") {
          window.queueController.init();
        }
      });
    }
  };

  syncStorefrontData();
  // Auto-sync polling every 8 seconds so visitors and mobile devices see updates in real-time
  setInterval(syncStorefrontData, 8000);

  // 10. Official Café Stamp Card (Admin Managed)
  initStorefrontLoyalty();
});

/* --------------------------------------------------------------------
   Storefront Loyalty Card Controller (Admin Stamped)
   -------------------------------------------------------------------- */
function initStorefrontLoyalty() {
  const searchInput = document.getElementById("storefrontLoyaltySearch");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      renderStorefrontLoyaltyCard(e.target.value.trim());
    });
  }

  renderStorefrontLoyaltyCard("");
}

function renderStorefrontLoyaltyCard(query = "") {
  const container = document.getElementById("storefrontStampGrid");
  const statusBadge = document.getElementById("storefrontLoyaltyStatusBadge");
  const banner = document.getElementById("storefrontLoyaltyRewardBanner");
  if (!container) return;

  const cards = (window.ALLENSAMA_CONFIG && window.ALLENSAMA_CONFIG.loyaltyCards) || [];
  
  let targetCard = null;
  if (query) {
    const q = query.toLowerCase();
    targetCard = cards.find(
      (c) =>
        (c.customerName && c.customerName.toLowerCase().includes(q)) ||
        (c.contact && c.contact.toLowerCase().includes(q))
    );
  }

  // If no search query or not found, fall back to default first card or shop demo
  const displayCard = targetCard || cards[0] || {
    customerName: "คุณ K*** (Facebook)",
    stamps: 4,
    rewardClaimed: false
  };

  const stamps = Math.min(10, Math.max(0, displayCard.stamps || 0));
  const isComplete = stamps >= 10;

  // Update Status Badge
  if (statusBadge) {
    if (targetCard) {
      statusBadge.innerHTML = `
        <span style="color: var(--c-coffee-dark); font-weight: 700;">
          <i class="fa-solid fa-user-tag" style="color: var(--c-pink-deep);"></i> ${escapeHTML(displayCard.customerName)}:
        </span>
        <span style="color: var(--c-pink-deep); margin-left: 6px;">
          <i class="fa-solid fa-paw"></i> สะสมแล้ว <b>${stamps}/10</b> ดวง
        </span>
      `;
    } else if (query) {
      statusBadge.innerHTML = `
        <span style="color: #EF476F; font-size: 0.8rem;">
          <i class="fa-solid fa-circle-exclamation"></i> ไม่พบชื่อ "${escapeHTML(query)}" (ทักแชทแจ้งอัลเลนซังเพื่อขอรับบัตรสะสมได้นะคะ ♡)
        </span>
      `;
    } else {
      statusBadge.innerHTML = `
        <span style="color: var(--c-coffee-soft); font-size: 0.8rem;">
          ตัวอย่างบัตรสะสม: <b>${escapeHTML(displayCard.customerName)}</b> (${stamps}/10 ดวง)
        </span>
      `;
    }
  }

  // Show / Hide Congratulation Banner
  if (banner) {
    banner.style.display = isComplete ? "block" : "none";
  }

  // Render 10 slots
  let slotsHtml = "";
  for (let i = 1; i <= 10; i++) {
    const isStamped = i <= stamps;
    const isSpecial = i === 10;

    if (isSpecial) {
      slotsHtml += `
        <div class="stamp-slot cafe-cup-slot special ${isStamped ? 'active stamp-popped' : ''}" 
             data-slot="${i}"
             title="${isStamped ? 'สะสมครบ 10 แก้วแล้ว! ได้รับภาพวาดฟรี' : 'รางวัลพิเศษ: สะสมครบ 10 แก้ว รับฟรีภาพวาด Mini Chibi!'}">
          <div class="stamp-inner-art">
            <i class="fa-solid fa-gift"></i>
          </div>
          <span class="stamp-num">FREE!</span>
        </div>
      `;
    } else {
      slotsHtml += `
        <div class="stamp-slot cafe-cup-slot ${isStamped ? 'active stamp-stamped' : ''}" 
             data-slot="${i}"
             title="แสตมป์แก้วที่ ${i} ${isStamped ? '(ประทับตราแล้ว)' : '(ยังไม่ได้ประทับตรา)'}">
          <div class="stamp-inner-art">
            <i class="fa-solid ${isStamped ? 'fa-mug-hot' : 'fa-circle-dot'}"></i>
          </div>
          <span class="stamp-num">#${i}</span>
        </div>
      `;
    }
  }

  container.innerHTML = slotsHtml;

  // Add click listener explaining that stamps are awarded by the admin
  container.querySelectorAll(".stamp-slot").forEach((slot) => {
    slot.addEventListener("click", () => {
      const slotNum = slot.dataset.slot;
      if (window.soundManager) window.soundManager.playPop();
      slot.classList.add("stamp-popped");
      setTimeout(() => slot.classList.remove("stamp-popped"), 400);

      if (slotNum === "10" && isComplete) {
        showToast(`🎉 ยินดีด้วยค่ะ! บัตรนี้สะสมครบ 10 แก้วแล้ว ทักแชทแจ้งอัลเลนซังเพื่อรับภาพวาดฟรีได้เลยนะคะ ♡`);
      } else {
        showToast(`☕ แสตมป์คาเฟ่: อัลเลนซังเป็นผู้ประทับตราให้เมื่อสั่งงานสำเร็จนะคะ ♡ (ปัจจุบันสะสมได้ ${stamps}/10 แก้ว)`);
      }
    });
  });
}

/* --------------------------------------------------------------------
   Render Commission Menu Cards
   -------------------------------------------------------------------- */
let _lastRenderedMenuJson = "";
function renderCommissionMenu() {
  const container = document.getElementById("commissionMenuContainer");
  if (!container) return;

  const safeEscape = (typeof escapeHTML === "function") 
    ? escapeHTML 
    : (window.escapeHTML || (str => String(str ?? "").replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])));

  const currentData = window.DataManager ? window.DataManager.get() : window.ALLENSAMA_CONFIG;
  let menuList = (currentData && Array.isArray(currentData.commissionMenu) && currentData.commissionMenu.length > 0)
    ? currentData.commissionMenu
    : ((window.ALLENSAMA_CONFIG && Array.isArray(window.ALLENSAMA_CONFIG.commissionMenu) && window.ALLENSAMA_CONFIG.commissionMenu.length > 0)
        ? window.ALLENSAMA_CONFIG.commissionMenu
        : ((typeof ALLENSAMA_CONFIG !== "undefined" && Array.isArray(ALLENSAMA_CONFIG.commissionMenu)) ? ALLENSAMA_CONFIG.commissionMenu : []));

  if (!menuList || menuList.length === 0) return;

  const currentJson = JSON.stringify(menuList);
  if (currentJson === _lastRenderedMenuJson && container.children.length > 0) {
    // Re-bind click listeners just in case
    container.querySelectorAll("[data-menu-title]").forEach((button) => {
      if (!button._hasOrderClick) {
        button._hasOrderClick = true;
        button.addEventListener("click", () => selectMenuForBrief(button.dataset.menuTitle));
      }
    });
    return; // Data has not changed, don't wipe DOM!
  }
  _lastRenderedMenuJson = currentJson;

  container.innerHTML = menuList
    .map(
      (item) => `
    <div class="menu-card cafe-drink-card is-visible">
      <!-- Café Table Stand Header -->
      <div class="menu-stand-header">
        <span class="stand-order-tag"><i class="fa-solid fa-mug-hot"></i> ${safeEscape(item.tableNo || "DRINK MENU")}</span>
        <span class="stand-pairing-title">${safeEscape(item.drinkPairing || item.title)}</span>
      </div>

      <div class="menu-card-top">
        <img src="${safeEscape(item.image || 'assets/images/sample-chibi.svg')}" alt="${safeEscape(item.title)}" class="menu-card-img" loading="lazy">
        <span class="menu-card-badge">${safeEscape(item.badge || 'แนะนำ')}</span>
        <span class="menu-category-tag">${safeEscape(item.category || 'Commission')}</span>
      </div>

      <div class="menu-card-body">
        <div class="menu-card-title-row">
          <h3 class="menu-card-title">${safeEscape(item.title)}</h3>
          <div class="menu-price-box">
            <span class="menu-price">${safeEscape(item.price)}</span>
            ${item.priceNote ? `<span class="menu-price-placeholder-note">${safeEscape(item.priceNote)}</span>` : ""}
          </div>
        </div>

        <p class="menu-card-subtitle">${safeEscape(item.subtitle || "")}</p>

        <ul class="menu-features-list">
          ${(Array.isArray(item.features) ? item.features : (typeof item.features === "string" ? item.features.split("\n") : []))
            .map(
              (f) => `
            <li><i class="fa-solid fa-cookie-bite"></i> <span>${safeEscape(f)}</span></li>
          `
            )
            .join("")}
        </ul>

        <div class="menu-card-footer">
          <div class="menu-turnaround">
            <i class="fa-solid fa-hourglass-start"></i> ปรุงเสิร์ฟใน: ${safeEscape(item.estimatedDays || "3 - 7 วัน")}
          </div>
          <a href="#contact" class="btn-card-order" data-menu-title="${safeEscape(item.title)}">
            <i class="fa-solid fa-mug-saucer"></i> สั่งเสิร์ฟเมนูนี้
          </a>
        </div>
      </div>
    </div>
  `
    )
    .join("");

  container.querySelectorAll("[data-menu-title]").forEach((button) => {
    button.addEventListener("click", () => selectMenuForBrief(button.dataset.menuTitle));
  });
}

/* --------------------------------------------------------------------
   Render Workflow Steps & Terms
   -------------------------------------------------------------------- */
function renderWorkflowAndTerms() {
  const stepsContainer = document.getElementById("workflowStepsGrid");
  const termsContainer = document.getElementById("termsList");

  if (stepsContainer && ALLENSAMA_CONFIG.workflowSteps) {
    stepsContainer.innerHTML = ALLENSAMA_CONFIG.workflowSteps
      .map(
        (step) => `
      <div class="workflow-step-card is-visible">
        <div class="step-icon-wrap">
          <i class="${escapeHTML(step.icon)}"></i>
        </div>
        <h4 class="step-card-title">${escapeHTML(step.title)}</h4>
        <p class="step-card-desc">${escapeHTML(step.desc)}</p>
      </div>
    `
      )
      .join("");
  }

  if (termsContainer && ALLENSAMA_CONFIG.terms) {
    termsContainer.innerHTML = ALLENSAMA_CONFIG.terms
      .map((term) => `<li>${escapeHTML(term)}</li>`)
      .join("");
  }
}

/* --------------------------------------------------------------------
   Navigation & Mobile Menu
   -------------------------------------------------------------------- */
function initNavigation() {
  const header = document.querySelector(".site-header");
  const toggleBtn = document.getElementById("navToggleBtn");
  const navMenu = document.getElementById("navMenu");
  const navLinks = document.querySelectorAll(".nav-link");

  // High-Performance 60fps Passive Scroll Tracking
  let isScrolling = false;
  const sections = Array.from(document.querySelectorAll("section[id]"));
  const navMap = new Map();
  navLinks.forEach((link) => {
    const href = link.getAttribute("href");
    if (href && href.startsWith("#")) {
      navMap.set(href.slice(1), link);
    }
  });

  function updateScrollState() {
    const scrollY = window.pageYOffset || document.documentElement.scrollTop;
    if (header) {
      if (scrollY > 40) {
        if (!header.classList.contains("scrolled")) header.classList.add("scrolled");
      } else {
        if (header.classList.contains("scrolled")) header.classList.remove("scrolled");
      }
    }

    // Active Section Detection without forced layout thrashing
    let activeId = "";
    for (let i = 0; i < sections.length; i++) {
      const section = sections[i];
      const top = section.offsetTop - 140;
      const height = section.offsetHeight;
      if (scrollY >= top && scrollY < top + height) {
        activeId = section.id;
        break;
      }
    }

    if (activeId) {
      navLinks.forEach((link) => link.classList.remove("active"));
      const target = navMap.get(activeId);
      if (target) target.classList.add("active");
    }

    isScrolling = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!isScrolling) {
        isScrolling = true;
        requestAnimationFrame(updateScrollState);
      }
    },
    { passive: true }
  );

  // Mobile Menu Toggle
  if (toggleBtn && navMenu) {
    toggleBtn.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("open");
      toggleBtn.innerHTML = isOpen
        ? '<i class="fa-solid fa-xmark"></i>'
        : '<i class="fa-solid fa-bars"></i>';
      if (window.soundManager) window.soundManager.playClick();
    });

  }

  // Let native anchor links perform the scroll. Close the mobile menu only
  // after that navigation has completed so hiding the link cannot cancel it.
  window.addEventListener("hashchange", () => {
    if (!navMenu || !navMenu.classList.contains("open")) return;
    navMenu.classList.remove("open");
    if (toggleBtn) toggleBtn.innerHTML = '<i class="fa-solid fa-bars"></i>';
  });
}

/* --------------------------------------------------------------------
   Brief Copy Generator (ช่วยลูกค้าสรุปบรีฟนำไปทักแชท)
   -------------------------------------------------------------------- */
function initBriefGenerator() {
  const btnCopy = document.getElementById("btnCopyBrief");
  if (!btnCopy) return;

  btnCopy.addEventListener("click", () => {
    const type = document.getElementById("briefMenuType").value;
    const charCount = document.getElementById("briefCharCount").value;
    const bgType = document.getElementById("briefBg").value;
    const commercial = document.getElementById("briefUsage").value;
    const note = document.getElementById("briefNote").value || "ตามที่ตกลงกันค่ะ";

    const briefText = `☕ [ALLENSAMA CAFÉ & STUDIO - ORDER SLIP]
สวัสดีค่ะอัลเลนซัง สนใจสั่งเสิร์ฟคอมมิชชั่นค่ะ ♡
------------------------------------------
☕ เมนูที่เลือก: ${type}
👥 จำนวนตัวละคร: ${charCount}
🎨 ฉากหลัง & บรรยากาศ: ${bgType}
💼 สิทธิ์การนำไปใช้: ${commercial}
✨ รายละเอียดเพิ่มเติม: ${note}
------------------------------------------
ขอสอบถามคิวงานและรายละเอียดเพิ่มเติมนะคะ ขอบคุณมากค่ะ ♡`;

    navigator.clipboard
      .writeText(briefText)
      .then(() => {
        showToast("คัดลอกใบสั่งงาน (Order Slip) สำเร็จ! นำไปทักแชทได้เลยนะคะ ✨");
        if (window.soundManager) window.soundManager.playPop();
      })
      .catch(() => {
        showToast("ไม่สามารถคัดลอกได้อัตโนมัติ รบกวนคัดลอกด้วยตนเองนะคะ ♡");
      });
  });
}

// Shortcut from menu card click to select brief
function selectMenuForBrief(menuTitle) {
  const select = document.getElementById("briefMenuType");
  if (select) {
    for (let i = 0; i < select.options.length; i++) {
      if (select.options[i].text.includes(menuTitle) || menuTitle.includes(select.options[i].value)) {
        select.selectedIndex = i;
        break;
      }
    }
  }
}

/* --------------------------------------------------------------------
   Floating Café Decorative Elements
   -------------------------------------------------------------------- */
function initFloatingDecor() {
  const layer = document.getElementById("floatingDecorLayer");
  if (!layer) return;

  layer.innerHTML = "";
  // Hand-Drawn Mini Cherries & Flowers along with Delicate Sparkles
  const symbols = ["✦", "✧", "☕", "♡", "⋆", "✨", "🌸"];
  const colors = ["#D88E9B", "#EBB6BF", "#E8CFAB", "#F4E4CB", "#B4A098"];
  const decorImages = [
    "assets/images/decor/decor-cherry-single.png",
    "assets/images/decor/decor-flower-single.png"
  ];
  const isMobile = window.innerWidth < 768;
  const count = isMobile ? 8 : 14;

  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.className = "decor-item";

    // Alternate every 3rd item with authentic hand-drawn mini cherry or flower
    if (i % 3 === 0) {
      const img = document.createElement("img");
      img.src = decorImages[(i / 3) % decorImages.length];
      img.alt = "Floating café particle";
      img.style.width = "20px";
      img.style.height = "auto";
      img.style.opacity = "0.55";
      img.style.pointerEvents = "none";
      el.appendChild(img);
    } else {
      el.textContent = symbols[i % symbols.length];
      el.style.color = colors[i % colors.length];
      el.style.fontSize = `${0.85 + Math.random() * 0.45}rem`;
      el.style.opacity = `${0.26 + Math.random() * 0.18}`;
    }

    el.style.left = `${4 + Math.random() * 92}%`;
    el.style.top = `${4 + Math.random() * 92}%`;
    el.style.animation = i % 2 === 0 ? "floatSlow1 12s ease-in-out infinite" : "floatSlow2 15s ease-in-out infinite";
    el.style.animationDelay = `${(i * 0.8) % 6}s`;
    layer.appendChild(el);
  }
}

/* --------------------------------------------------------------------
   Apply Dynamic Shop Settings (จากหลังบ้าน Admin)
   -------------------------------------------------------------------- */
function applyDynamicShopSettings() {
  // Apply Active Theme from Admin settings
  try {
    const adminStyle = localStorage.getItem("ALLENSAMA_ADMIN_CUSTOM_STYLE");
    let activeTheme = localStorage.getItem("ALLENSAMA_ACTIVE_THEME");
    if (!activeTheme && adminStyle) {
      const parsed = JSON.parse(adminStyle);
      activeTheme = parsed.theme;
    }
    if (activeTheme && activeTheme !== "default") {
      document.body.setAttribute("data-theme", activeTheme);
    } else {
      document.body.removeAttribute("data-theme");
    }
  } catch (e) {
    console.warn("Could not read theme in storefront", e);
  }

  const currentData = window.DataManager ? window.DataManager.get() : window.ALLENSAMA_CONFIG;
  const shop = (currentData && currentData.shop) ? currentData.shop : (window.ALLENSAMA_CONFIG ? window.ALLENSAMA_CONFIG.shop : null);
  if (!shop) return;

  // Status badge on Navbar
  const navBadgeText = document.querySelector(".status-badge-nav span:last-child");
  const navDot = document.querySelector(".status-dot-pulse");
  if (navBadgeText && shop.statusBadge) {
    navBadgeText.textContent = shop.statusBadge;
  }
  if (navDot && shop.isOpen === false) {
    navDot.style.background = "#EF476F";
  }

  // Welcome note on blackboard
  const boardQuote = document.querySelector(".board-quote");
  if (boardQuote && shop.welcomeQuote) {
    boardQuote.textContent = `“${shop.welcomeQuote.replace(/[“”"]/g, "")}”`;
  }

  // Mascot Image & Name across storefront
  if (shop.mascotImage) {
    const heroMascot = document.getElementById("heroMascotImg");
    if (heroMascot) heroMascot.src = shop.mascotImage;

    const brandIcons = document.querySelectorAll(".brand-mascot-icon img, #navBrandMascotImg");
    brandIcons.forEach((img) => {
      img.src = shop.mascotImage;
    });

    const preloaderIcon = document.querySelector(".preloader-mascot-box img");
    if (preloaderIcon) preloaderIcon.src = shop.mascotImage;

    const contactChef = document.querySelector(".sticker-contact-chef");
    if (contactChef) contactChef.src = shop.mascotImage;

    // Apply circular clipping if image has background (or if configured)
    const shapeMode = shop.mascotShape || "auto";
    const applyShapeToTargets = (isCircle) => {
      const targets = [
        document.getElementById("heroMascotImg"),
        document.querySelector(".sticker-contact-chef"),
        document.querySelector(".preloader-mascot-box img")
      ];
      targets.forEach((el) => {
        if (!el) return;
        if (isCircle) {
          el.classList.add("has-bg-circle");
          el.classList.remove("is-transparent-sticker");
        } else {
          el.classList.remove("has-bg-circle");
          el.classList.add("is-transparent-sticker");
        }
      });
    };

    if (shapeMode === "circle") {
      applyShapeToTargets(true);
    } else if (shapeMode === "free") {
      applyShapeToTargets(false);
    } else if (typeof checkImageHasBackground === "function") {
      checkImageHasBackground(shop.mascotImage, (hasBg) => {
        applyShapeToTargets(hasBg);
      });
    } else {
      const isJpg = /\.(jpe?g|webp)($|\?)/i.test(shop.mascotImage);
      applyShapeToTargets(isJpg);
    }
  }

  const mascotBadgeTag = document.querySelector(".mascot-badge-tag");
  if (mascotBadgeTag && shop.mascotName) {
    mascotBadgeTag.innerHTML = `<span>🐾 ${shop.mascotName}</span>`;
  }
}

/* --------------------------------------------------------------------
   Scroll Reveal Animations
   -------------------------------------------------------------------- */
function initScrollReveal() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.02,
      rootMargin: "0px 0px 60px 0px"
    }
  );

  window.scrollRevealObserver = observer;

  document.querySelectorAll(".reveal-on-scroll").forEach((el) => {
    observer.observe(el);
  });
}

function observeNewScrollRevealElements() {
  if (window.scrollRevealObserver) {
    document.querySelectorAll(".reveal-on-scroll:not(.is-visible)").forEach((el) => {
      window.scrollRevealObserver.observe(el);
    });
  }
}
