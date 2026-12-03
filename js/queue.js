/**
 * ====================================================================
 * Allensama - Queue Status Controller
 * ระบบดูคิวงานสไตล์บัตรคิวร้านกาแฟ (Café Queue Tickets)
 * ====================================================================
 */

class QueueController {
  constructor() {
    this.currentFilter = "all";
    this.searchQuery = "";
    this._eventsBound = false;

    // DOM Elements
    this.container = document.getElementById("queueTicketsGrid");
    this.statTotal = document.getElementById("qStatTotal");
    this.statDoing = document.getElementById("qStatDoing");
    this.statWaiting = document.getElementById("qStatWaiting");
    this.statDone = document.getElementById("qStatDone");
    this.searchInput = document.getElementById("queueSearchInput");
    this.filterButtons = document.querySelectorAll(".btn-q-filter");

    this.init();
    this.bindEvents();
    this.bindDataSyncEvents();
  }

  getFreshQueueData() {
    const data = window.DataManager ? window.DataManager.get() : window.ALLENSAMA_CONFIG;
    if (data && Array.isArray(data.queue) && data.queue.length > 0) {
      return data.queue;
    }
    if (window.ALLENSAMA_CONFIG && Array.isArray(window.ALLENSAMA_CONFIG.queue) && window.ALLENSAMA_CONFIG.queue.length > 0) {
      return window.ALLENSAMA_CONFIG.queue;
    }
    return (typeof ALLENSAMA_CONFIG !== "undefined" && Array.isArray(ALLENSAMA_CONFIG.queue)) ? ALLENSAMA_CONFIG.queue : [];
  }

  init() {
    this.queueData = this.getFreshQueueData();
    this.applyFilter();
    this.updateStats();
  }

  updateStats() {
    const total = this.queueData.length;
    const doing = this.queueData.filter((q) => q.status === "in-progress").length;
    const waiting = this.queueData.filter((q) => q.status === "waiting").length;
    const done = this.queueData.filter((q) => q.status === "completed").length;

    if (this.statTotal) this.statTotal.textContent = total;
    if (this.statDoing) this.statDoing.textContent = doing;
    if (this.statWaiting) this.statWaiting.textContent = waiting;
    if (this.statDone) this.statDone.textContent = done;
  }

  bindDataSyncEvents() {
    window.addEventListener("allensama-data-updated", () => {
      this.init();
    });

    window.addEventListener("storage", (e) => {
      if (e.key === "ALLENSAMA_DATA_STORE") {
        this.init();
      }
    });
  }

  bindEvents() {
    if (this._eventsBound) return;
    this._eventsBound = true;

    // Search input
    if (this.searchInput) {
      this.searchInput.addEventListener("input", (e) => {
        this.searchQuery = e.target.value.toLowerCase().trim();
        this.applyFilter();
      });
    }

    // Filter Buttons
    if (this.filterButtons) {
      this.filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          this.filterButtons.forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          this.currentFilter = btn.dataset.status;
          this.applyFilter();
          if (window.soundManager) window.soundManager.playClick();
        });
      });
    }
  }

  applyFilter() {
    this.filteredQueue = (this.queueData || []).filter((item) => {
      // 1. Status Filter
      const matchStatus = this.currentFilter === "all" || item.status === this.currentFilter;

      // 2. Search Query Filter (Matches ID, client name, or type)
      const matchSearch =
        !this.searchQuery ||
        (item.id && item.id.toLowerCase().includes(this.searchQuery)) ||
        (item.clientName && item.clientName.toLowerCase().includes(this.searchQuery)) ||
        (item.type && item.type.toLowerCase().includes(this.searchQuery));

      return matchStatus && matchSearch;
    });

    this.renderQueue();
  }

  renderQueue() {
    if (!this.container) return;
    const safeEscape = (typeof escapeHTML === "function") 
      ? escapeHTML 
      : (window.escapeHTML || (str => String(str ?? "").replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])));

    if (!this.filteredQueue || this.filteredQueue.length === 0) {
      this.container.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px; background: #FFF; border-radius: 20px; border: 2px dashed #EED9C4;">
          <p style="font-size: 1.3rem; font-family: var(--font-display); color: var(--c-coffee-dark); margin-bottom: 6px;">
            🔍 ไม่พบคิวงานที่ตรงกับการค้นหาค่ะ
          </p>
          <p style="font-size: 0.9rem; color: var(--c-coffee-soft);">
            ลองตรวจสอบชื่อ หรือพิมพ์ค้นหาด้วยหมายเลขคิว เช่น Q01, Q02 ดูนะคะ ♡
          </p>
        </div>
      `;
      return;
    }

    this.container.innerHTML = this.filteredQueue
      .map((item) => {
        let statusBadgeClass = "waiting";
        let statusIcon = "fa-clock";

        if (item.status === "completed") {
          statusBadgeClass = "completed";
          statusIcon = "fa-circle-check";
        } else if (item.status === "in-progress") {
          statusBadgeClass = "in-progress";
          statusIcon = "fa-mug-hot fa-bounce";
        }

        const dateNote =
          item.status === "completed"
            ? `เสิร์ฟแล้วเมื่อ: ${safeEscape(item.completionDate || "-")}`
            : `กำหนดเสิร์ฟโดยประมาณ: ${safeEscape(item.estimatedDone || "รอระบุ")}`;

        return `
        <div class="queue-ticket-card is-visible">
          <div class="ticket-header">
              <div class="ticket-q-id">
                <i class="fa-solid fa-receipt"></i> #${safeEscape(item.id)}
            </div>
              <span class="ticket-status-badge ${statusBadgeClass}">
                <i class="fa-solid ${statusIcon}"></i> ${safeEscape(item.statusText || item.status || "รอคิว")}
            </span>
          </div>

          <div class="ticket-client-row">
            <h4 class="ticket-client-name">
              <i class="fa-regular fa-user" style="font-size: 0.85em; opacity: 0.7;"></i> ${safeEscape(item.clientName || "-")}
            </h4>
            <div class="ticket-type-text">
              <i class="fa-solid fa-palette" style="color: var(--c-pink-deep);"></i> เมนู: <b>${safeEscape(item.type || "-")}</b>
            </div>
          </div>

          <!-- Progress Bar with Café Brewing Label -->
          <div class="ticket-progress-header">
            <span><i class="fa-solid fa-fire-burner" style="color: var(--c-caramel);"></i> สถานะการปรุงภาพ:</span>
            <span style="font-weight: 700; color: var(--c-coffee-dark);">${Number(item.progress) || 0}%</span>
          </div>
          <div class="ticket-progress-bar-wrap">
          <div class="ticket-progress-fill ${statusBadgeClass}" style="width: ${Math.min(100, Math.max(0, Number(item.progress) || 0))}%"></div>
          </div>

          <!-- Current Step -->
          <div class="ticket-current-step">
            <i class="fa-solid fa-clipboard-check" style="color: var(--c-pink-deep);"></i>
            <span>${safeEscape(item.currentStep || "-")}</span>
          </div>

          <!-- Dates -->
          <div class="ticket-dates-row">
          <span>จองเมื่อ: ${safeEscape(item.dateBooked || "-")}</span>
            <span style="font-weight: 600; color: var(--c-coffee-main);">${dateNote}</span>
          </div>

        </div>
      `;
      })
      .join("");
  }
}

// Initialize when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.queueController = new QueueController();
});
