/**
 * ====================================================================
 * Allensama - Mascot Interactive Controller
 * มาสคอตน้องแมวขนฟูสีครีมในแก้วเครื่องดื่ม (Creamy-chan)
 * ====================================================================
 */

class MascotController {
  constructor() {
    this.refreshQuotes();
    this.currentQuoteIndex = 0;
    this.bubbleElement = document.getElementById("mascotBubbleText");
    this.mascotElement = document.getElementById("heroMascotImg");
    this.init();
  }

  refreshQuotes() {
    const currentData = window.DataManager ? window.DataManager.get() : window.ALLENSAMA_CONFIG;
    const cfg = currentData && currentData.shop && currentData.shop.mascotQuotes;
    let list = [];
    if (Array.isArray(cfg) && cfg.length > 0) {
      list = cfg.map(q => String(q || "").trim()).filter(q => q.length > 0);
    }
    if (list.length === 0) {
      list = [
        "ยินดีต้อนรับสู่ Allensama Studio ค่า ☕✨",
        "แวะจิบกาแฟอุ่น ๆ แล้วชมตัวอย่างผลงานก่อนได้เลยนะคะ ♡",
        "วันนี้รับเป็น Chibi Frappe หรือภาพวาด Portrait ดีคะ 🍰",
        "สามารถเช็กคิวงานและระยะเวลาเสิร์ฟที่บอร์ดด้านล่างได้เลยค่ะ 🐾",
        "ปรึกษาบรีฟหรือโทนสีที่ชอบ ทักแชทหาอัลเลนซังได้เสมอนะคะ ✨",
        "พร้อมสร้างสรรค์ผลงานภาพวาดที่ตรงใจคุณที่สุดค่ะ 🎨"
      ];
    }
    this.quotes = list;
  }

  init() {
    this.refreshQuotes();

    if (!this.mascotElement) {
      this.mascotElement = document.getElementById("heroMascotImg");
    }
    if (!this.bubbleElement) {
      this.bubbleElement = document.getElementById("mascotBubbleText");
    }

    // Apply mascot image if configured
    const currentData = window.DataManager ? window.DataManager.get() : window.ALLENSAMA_CONFIG;
    const shop = currentData && currentData.shop;
    if (shop && shop.mascotImage && this.mascotElement) {
      this.mascotElement.src = shop.mascotImage;
    }

    // Set initial quote with guaranteed visibility
    if (this.bubbleElement && this.quotes && this.quotes.length > 0) {
      const initialText = this.quotes[this.currentQuoteIndex] || this.quotes[0];
      this.bubbleElement.textContent = initialText;
      this.bubbleElement.style.opacity = "1";
    }

    // Click Mascot Event (prevent duplicate listeners)
    if (this.mascotElement && !this.mascotElement._hasMascotClick) {
      this.mascotElement._hasMascotClick = true;
      this.mascotElement.addEventListener("click", (e) => {
        this.handleMascotClick(e);
      });
    }

    // Auto rotate quotes every 6 seconds (clear previous interval to prevent stacking)
    if (this._rotateInterval) {
      clearInterval(this._rotateInterval);
    }
    this._rotateInterval = setInterval(() => {
      this.rotateQuote();
    }, 6000);
  }

  rotateQuote() {
    if (!this.bubbleElement) {
      this.bubbleElement = document.getElementById("mascotBubbleText");
    }
    if (!this.bubbleElement || !this.quotes || this.quotes.length === 0) return;
    this.currentQuoteIndex = (this.currentQuoteIndex + 1) % this.quotes.length;
    const nextQuote = this.quotes[this.currentQuoteIndex] || "ยินดีต้อนรับสู่ Allensama Studio ค่า ☕✨";
    
    // Always update text and ensure full visibility (no stuck opacity)
    this.bubbleElement.textContent = nextQuote;
    this.bubbleElement.style.opacity = "1";
  }

  handleMascotClick(e) {
    // 1. Trigger heart burst
    this.createHeartBurst(e.clientX, e.clientY);

    // 2. Play cute sound
    if (window.soundManager) {
      window.soundManager.playCuteMeow();
    }

    // 3. Jiggle animation
    this.mascotElement.classList.add("mascot-jiggle");
    setTimeout(() => {
      this.mascotElement.classList.remove("mascot-jiggle");
    }, 600);

    // 4. Change speech instantly
    this.rotateQuote();
  }

  createHeartBurst(x, y) {
    const symbols = ["💖", "🌸", "✨", "☕", "🐾", "🍰"];
    const count = 6;

    for (let i = 0; i < count; i++) {
      const heart = document.createElement("div");
      heart.className = "heart-particle";
      heart.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      
      const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.4 - 0.2);
      const distance = 60 + Math.random() * 60;
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance - 40;

      heart.style.left = `${x}px`;
      heart.style.top = `${y}px`;
      heart.style.setProperty("--tx", `${tx}px`);
      heart.style.setProperty("--ty", `${ty}px`);

      document.body.appendChild(heart);

      setTimeout(() => {
        heart.remove();
      }, 1200);
    }
  }
}

// Initialize when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.mascotController = new MascotController();
});
