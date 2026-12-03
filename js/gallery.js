/**
 * ====================================================================
 * Allensama - Gallery & Lightbox Controller
 * จัดการแสดงผลงาน, ระบบฟิลเตอร์หมวดหมู่, ระบบแบ่งหน้า (Pagination)
 * และ Lightbox ดูภาพขยาย
 * ====================================================================
 */

class GalleryController {
  constructor() {
    this.galleryData = this.getFreshGalleryData();
    this.currentCategory = "all";
    this.currentIndex = 0;
    this.filteredItems = [...this.galleryData];

    // Pagination Configuration (จัดระเบียบ 6 ผลงานต่อหน้า = 2 แถว แถวละ 3 ชิ้น สไตล์เดียวกับเมนูคอมมิชชั่น)
    this.currentPage = 1;
    this.itemsPerPage = 6;

    // DOM Elements
    this.gridContainer = document.getElementById("galleryGrid");
    this.filterContainer = document.getElementById("galleryFilterTabs");
    this.paginationContainer = document.getElementById("galleryPagination");

    // Lightbox Modal Elements
    this.modal = document.getElementById("lightboxModal");
    this.modalImg = document.getElementById("lightboxImg");
    this.modalTitle = document.getElementById("lightboxTitle");
    this.modalDesc = document.getElementById("lightboxDesc");
    this.modalCategory = document.getElementById("lightboxCategory");
    this.closeBtn = document.getElementById("lightboxClose");
    this.prevBtn = document.getElementById("lightboxPrev");
    this.nextBtn = document.getElementById("lightboxNext");

    this.init();
  }

  getFreshGalleryData() {
    const data = window.DataManager ? window.DataManager.get() : window.ALLENSAMA_CONFIG;
    return (data && data.gallery) || (window.ALLENSAMA_CONFIG && window.ALLENSAMA_CONFIG.gallery) || [];
  }

  init() {
    this.galleryData = this.getFreshGalleryData();
    this.renderFilters();
    this.renderGallery();
    this.bindEvents();
  }

  renderFilters() {
    if (!this.filterContainer) return;

    const categories = [
      { key: "all", label: "ทั้งหมด (All)" },
      { key: "chibi", label: "🧁 Chibi / SD" },
      { key: "bustup", label: "☕ Bust-up" },
      { key: "halfbody", label: "🥞 Half Body" },
      { key: "fullbody", label: "✨ Full Body" },
      { key: "custom", label: "🧋 Character Design" },
      { key: "mascot", label: "🐱 Mascot" }
    ];

    this.filterContainer.innerHTML = categories
      .map(
        (cat) => `
        <button class="filter-btn ${cat.key === this.currentCategory ? "active" : ""}" data-category="${cat.key}">
          ${cat.label}
        </button>
      `
      )
      .join("");

    this.filterContainer.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.filterContainer.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.filterGallery(btn.dataset.category);
        if (window.soundManager) window.soundManager.playClick();
      });
    });
  }

  filterGallery(category) {
    this.currentCategory = category;
    this.currentPage = 1; // รีเซ็ตกลับไปหน้า 1 ทุกครั้งที่เปลี่ยนหมวดหมู่
    this.galleryData = this.getFreshGalleryData();

    if (category === "all") {
      this.filteredItems = [...this.galleryData];
    } else {
      this.filteredItems = this.galleryData.filter(
        (item) => (item.category || "").toLowerCase() === category.toLowerCase()
      );
    }
    this.renderGallery();
  }

  renderGallery() {
    if (!this.gridContainer) return;

    // Refresh dynamic data in case admin updated
    this.galleryData = this.getFreshGalleryData();
    if (this.currentCategory === "all") {
      this.filteredItems = [...this.galleryData];
    } else {
      this.filteredItems = this.galleryData.filter(
        (item) => (item.category || "").toLowerCase() === this.currentCategory.toLowerCase()
      );
    }

    if (this.filteredItems.length === 0) {
      this.gridContainer.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--c-coffee-soft);">
          <p style="font-size: 1.1rem; font-weight: 600;">ยังไม่มีผลงานในหมวดหมู่นี้ค่ะ ♡</p>
          <p style="font-size: 0.9rem;">รอติดตามผลงานใหม่จากอัลเลนซังได้เร็ว ๆ นี้นะคะ</p>
        </div>
      `;
      if (this.paginationContainer) {
        this.paginationContainer.innerHTML = "";
      }
      return;
    }

    // คำนวณระบบแบ่งหน้า (Pagination)
    const totalItems = this.filteredItems.length;
    const totalPages = Math.ceil(totalItems / this.itemsPerPage) || 1;

    // ตรวจสอบขอบเขตหน้าปัจจุบัน
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    if (this.currentPage < 1) this.currentPage = 1;

    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = Math.min(startIndex + this.itemsPerPage, totalItems);
    const pageItems = this.filteredItems.slice(startIndex, endIndex);

    // แสดงการ์ดผลงานเฉพาะหน้าปัจจุบัน
    this.gridContainer.innerHTML = pageItems
      .map((item, localIndex) => {
        const globalIndex = startIndex + localIndex;
        const tags = Array.isArray(item.tags)
          ? item.tags
          : typeof item.tags === "string"
          ? item.tags.split(",").map((t) => t.trim()).filter(Boolean)
          : [];
        const catName = item.categoryName || item.category || "General";
        const imgUrl = item.image || "assets/images/sample-chibi.svg";
        const title = item.title || "ผลงานวาด";
        const desc = item.description || "";

        return `
          <div class="gallery-card is-visible" data-index="${globalIndex}">
            <!-- Top Image Banner (สไตล์เดียวกับเมนูคอมมิชชั่นภาพสอง) -->
            <div class="gallery-card-top">
              <img src="${escapeHTML(imgUrl)}" alt="${escapeHTML(title)}" class="gallery-card-img" loading="lazy">
              <span class="gallery-category-tag">${escapeHTML(catName)}</span>
              <div class="gallery-card-overlay">
                <div class="gallery-zoom-icon">
                  <i class="fa-solid fa-magnifying-glass-plus"></i>
                </div>
              </div>
            </div>

            <!-- Card Body (สไตล์เดียวกับเมนูคอมมิชชั่นภาพสอง) -->
            <div class="gallery-card-body">
              <div class="gallery-card-title-row">
                <h3 class="gallery-card-title">${escapeHTML(title)}</h3>
                <span class="gallery-view-hint"><i class="fa-solid fa-expand"></i> ดูภาพขยาย</span>
              </div>
              <p class="gallery-card-desc">${escapeHTML(desc)}</p>
              <div class="gallery-tags-row">
                ${tags.map((tag) => `<span class="gallery-tag-pill">#${escapeHTML(tag)}</span>`).join("")}
              </div>
              <div class="gallery-card-footer">
                <div class="gallery-footer-info">
                  <i class="fa-solid fa-palette" style="color: var(--c-pink-deep);"></i> ${escapeHTML(catName)}
                </div>
                <span class="btn-card-order" style="padding: 6px 16px; font-size: 0.82rem; cursor: pointer;">
                  ชมภาพเต็ม <i class="fa-solid fa-arrow-right"></i>
                </span>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    // เชื่อมต่อคลิกเปิด Lightbox ตาม Global Index
    this.gridContainer.querySelectorAll(".gallery-card").forEach((card) => {
      card.addEventListener("click", () => {
        const index = parseInt(card.dataset.index, 10);
        this.openLightbox(index);
      });
    });

    // แสดงแถบปุ่มแบ่งหน้า (Pagination Controls)
    this.renderPagination(totalPages, totalItems, startIndex, endIndex);
  }

  renderPagination(totalPages, totalItems, startIndex, endIndex) {
    if (!this.paginationContainer) return;

    // ถ้ามีหน้าเดียวหรือไม่เกินจำนวนต่อหน้า ให้แสดงสถานะบอกจำนวนผลงานแบบมินิมอล
    if (totalPages <= 1) {
      this.paginationContainer.innerHTML = `
        <div class="page-info">
          แสดงทั้งหมด <b>${totalItems}</b> ผลงานในหมวดหมู่นี้ ♡
        </div>
      `;
      return;
    }

    let buttonsHtml = "";

    // ปุ่มหน้าก่อนหน้า (Previous)
    const isPrevDisabled = this.currentPage === 1;
    buttonsHtml += `
      <button class="page-btn page-nav" ${isPrevDisabled ? "disabled" : ""} data-page="${this.currentPage - 1}" title="ไปยังหน้าก่อนหน้า">
        <i class="fa-solid fa-chevron-left"></i> ก่อนหน้า
      </button>
    `;

    // ปุ่มตัวเลขหน้า
    for (let p = 1; p <= totalPages; p++) {
      const isActive = p === this.currentPage;
      buttonsHtml += `
        <button class="page-btn page-num ${isActive ? "active" : ""}" data-page="${p}" title="หน้าที่ ${p}">
          ${p}
        </button>
      `;
    }

    // ปุ่มหน้าถัดไป (Next)
    const isNextDisabled = this.currentPage === totalPages;
    buttonsHtml += `
      <button class="page-btn page-nav" ${isNextDisabled ? "disabled" : ""} data-page="${this.currentPage + 1}" title="ไปยังหน้าถัดไป">
        ถัดไป <i class="fa-solid fa-chevron-right"></i>
      </button>
    `;

    this.paginationContainer.innerHTML = `
      <div class="pagination-controls">
        ${buttonsHtml}
      </div>
      <div class="page-info">
        แสดง <b>${startIndex + 1} - ${endIndex}</b> จากทั้งหมด <b>${totalItems}</b> ผลงาน (หน้า <b>${this.currentPage}</b> / ${totalPages})
      </div>
    `;

    // ผูก Event Listener ให้ปุ่มเปลี่ยนหน้า
    this.paginationContainer.querySelectorAll(".page-btn:not([disabled])").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetPage = parseInt(btn.dataset.page, 10);
        if (targetPage && targetPage !== this.currentPage) {
          this.goToPage(targetPage);
        }
      });
    });
  }

  goToPage(page) {
    this.currentPage = page;
    this.renderGallery();
    if (window.soundManager) window.soundManager.playPop();

    // เลื่อนหน้าจออย่างนุ่มนวลกลับมาที่ส่วนหัวของแกลเลอรี
    const gallerySection = document.getElementById("gallery");
    if (gallerySection) {
      const yOffset = -90;
      const y = gallerySection.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  }

  bindEvents() {
    // Lightbox Controls
    if (this.closeBtn) {
      this.closeBtn.addEventListener("click", () => this.closeLightbox());
    }

    if (this.prevBtn) {
      this.prevBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.navigate(-1);
      });
    }

    if (this.nextBtn) {
      this.nextBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.navigate(1);
      });
    }

    if (this.modal) {
      this.modal.addEventListener("click", (e) => {
        if (e.target === this.modal) {
          this.closeLightbox();
        }
      });
    }

    // Keyboard navigation
    document.addEventListener("keydown", (e) => {
      if (!this.modal || !this.modal.classList.contains("active")) return;
      if (e.key === "Escape") this.closeLightbox();
      if (e.key === "ArrowLeft") this.navigate(-1);
      if (e.key === "ArrowRight") this.navigate(1);
    });
  }

  openLightbox(index) {
    if (!this.filteredItems[index] || !this.modal) return;
    this.currentIndex = index;
    this.updateLightboxContent();
    this.modal.classList.add("active");
    document.body.style.overflow = "hidden";
    if (window.soundManager) window.soundManager.playPop();
  }

  closeLightbox() {
    if (!this.modal) return;
    this.modal.classList.remove("active");
    document.body.style.overflow = "";
    if (window.soundManager) window.soundManager.playClick();
  }

  navigate(direction) {
    const newIndex = this.currentIndex + direction;
    if (newIndex >= 0 && newIndex < this.filteredItems.length) {
      this.currentIndex = newIndex;
      this.updateLightboxContent();
      if (window.soundManager) window.soundManager.playPop();
    }
  }

  updateLightboxContent() {
    const item = this.filteredItems[this.currentIndex];
    if (!item) return;

    if (this.modalImg) this.modalImg.src = item.image || "assets/images/sample-chibi.svg";
    if (this.modalTitle) this.modalTitle.textContent = item.title || "ผลงานวาด";
    if (this.modalDesc) this.modalDesc.textContent = item.description || "";
    if (this.modalCategory) this.modalCategory.textContent = item.categoryName || item.category || "General";

    // Toggle navigation button visibility at borders
    if (this.prevBtn) {
      this.prevBtn.style.opacity = this.currentIndex === 0 ? "0.35" : "1";
      this.prevBtn.style.pointerEvents = this.currentIndex === 0 ? "none" : "auto";
    }
    if (this.nextBtn) {
      this.nextBtn.style.opacity = this.currentIndex === this.filteredItems.length - 1 ? "0.35" : "1";
      this.nextBtn.style.pointerEvents = this.currentIndex === this.filteredItems.length - 1 ? "none" : "auto";
    }
  }
}

// Initialize when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.galleryController = new GalleryController();
});
