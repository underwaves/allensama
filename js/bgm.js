/**
 * ====================================================================
 * Allensama - Café Background Music (YouTube BGM Player)
 * เครื่องเล่นเพลงคาเฟ่พาสเทล เชื่อมต่อกับ YouTube ได้อย่างสมบูรณ์แบบ
 * เล่นเพลงทันทีที่เข้าสู่เว็บไซต์ (Instant Autoplay upon Visit)
 * ====================================================================
 */

(function () {
  'use strict';

  // Helper to extract YouTube video ID from various link styles
  function extractYouTubeId(url) {
    if (!url) return '';
    url = url.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(url)) return url;
    const regExp = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/;
    const match = url.match(regExp);
    return match ? match[1] : '';
  }

  class CafeBGMManager {
    constructor() {
      this.player = null;
      this.isApiReady = false;
      this.isPlaying = false;
      this.isMuted = false;
      this.hasUserInteracted = false;
      this.pendingPlay = false;
      this.hasTriedFallback = false;
      this.currentVideoId = '';
      this.config = null;
      this._removeUnlockListeners = null;

      this.init();
    }

    init() {
      this.loadConfig();
      if (!this.config || !this.config.enabled) {
        // If disabled, don't show player
        return;
      }

      // Default to reliable verified cafe track
      let vid = extractYouTubeId(this.config.youtubeUrl);
      if (!vid || vid === '0tOXxuKkE4M') {
        vid = 'BGiZSH-ozvM';
      }
      this.currentVideoId = vid;

      this.createWidgetDOM();
      // Inject YouTube API immediately for fastest audio startup
      this.injectYouTubeAPI();
      this.setupAutoplayListener();

      // Listen for data updates to auto-switch track
      window.addEventListener('allensama-data-updated', () => {
        this.reloadConfig();
      });
    }

    loadConfig() {
      const data = window.DataManager ? window.DataManager.get() : window.ALLENSAMA_CONFIG;
      this.config = (data && data.bgm) ? data.bgm : {
        enabled: true,
        youtubeUrl: 'https://youtu.be/BGiZSH-ozvM',
        title: 'Let’s relax with some music - roti ☕✨',
        volume: 50,
        autoplay: true,
        loop: true
      };
      if (typeof this.config.volume !== 'number') {
        this.config.volume = 50;
      }
      // Ensure autoplay and enabled are true
      this.config.autoplay = true;
      this.config.enabled = true;
    }

    injectYouTubeAPI() {
      // 1. Create in-viewport container with non-zero dimensions to avoid browser throttling
      // (Positioned at bottom:0; left:0; width:200px; height:200px; opacity:0.001; pointer-events:none; z-index:-1)
      if (!document.getElementById('cafeYtAudioWrapper')) {
        const wrap = document.createElement('div');
        wrap.id = 'cafeYtAudioWrapper';
        wrap.style.cssText = 'position:fixed;bottom:0;left:0;width:200px;height:200px;opacity:0.001;pointer-events:none;z-index:-1;overflow:hidden;';
        wrap.innerHTML = '<div id="cafeYtPlayerFrame"></div>';
        document.body.appendChild(wrap);
      }

      // 2. Load YouTube IFrame API Script
      if (!window.YT) {
        const prevCallback = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          if (typeof prevCallback === 'function') prevCallback();
          this.onApiReady();
        };

        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        document.head.appendChild(tag);
      } else if (window.YT && window.YT.Player) {
        this.onApiReady();
      }
    }

    onApiReady() {
      this.isApiReady = true;
      try {
        this.player = new window.YT.Player('cafeYtPlayerFrame', {
          width: '200',
          height: '200',
          videoId: this.currentVideoId,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            autoplay: 1, // Start autoplaying immediately
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            origin: window.location.origin,
            enablejsapi: 1
          },
          events: {
            onReady: (event) => this.onPlayerReady(event),
            onStateChange: (event) => this.onPlayerStateChange(event),
            onError: (event) => this.onPlayerError(event)
          }
        });

        // Ensure allow attributes on iframe
        setTimeout(() => {
          try {
            const iframe = document.querySelector('#cafeYtAudioWrapper iframe');
            if (iframe) {
              iframe.setAttribute('allow', 'autoplay *; encrypted-media *');
              iframe.setAttribute('title', 'Allensama Café BGM');
            }
          } catch (e) {}
        }, 100);
      } catch (err) {
        console.warn('YouTube Player init error:', err);
      }
    }

    onPlayerReady(event) {
      this.player = event.target;
      try {
        const iframe = event.target.getIframe ? event.target.getIframe() : document.querySelector('#cafeYtAudioWrapper iframe');
        if (iframe) {
          iframe.setAttribute('allow', 'autoplay *; encrypted-media *');
        }
      } catch (e) {}

      const vol = typeof this.config.volume === 'number' ? Math.max(50, this.config.volume) : 65;

      // Attempt unmuted play first; if browser restricts autoplay, fallback to muted play until first touch/click
      try {
        this.player.unMute();
        this.player.setVolume(vol);
        this.player.playVideo();
        this.isPlaying = true;
      } catch (e) {
        try {
          this.player.mute();
          this.player.playVideo();
        } catch (mErr) {}
      }
    }

    onPlayerStateChange(event) {
      // YT.PlayerState.PLAYING = 1, PAUSED = 2, ENDED = 0, BUFFERING = 3
      if (event.data === 1) {
        this.isPlaying = true;
        const vol = typeof this.config.volume === 'number' ? Math.max(50, this.config.volume) : 65;
        try {
          if (typeof this.player.isMuted === 'function' && this.player.isMuted()) {
            this.player.unMute();
          }
          if (typeof this.player.setVolume === 'function') {
            this.player.setVolume(vol);
          }
        } catch (e) {}
        this.isMuted = false;
        this.updateMuteUI();
        this.updateUI(true);
      } else if (event.data === 2) {
        this.isPlaying = false;
        this.updateUI(false);
      } else if (event.data === 0) {
        // Seamless loop without breaking live streams
        if (this.config.loop !== false) {
          try {
            this.player.seekTo(0);
            this.player.playVideo();
          } catch (e) {}
        } else {
          this.isPlaying = false;
          this.updateUI(false);
        }
      }
    }

    onPlayerError(event) {
      console.warn('YouTube BGM Player error:', event.data);
      // List of rock-solid reliable cafe lofi tracks
      const fallbacks = ['Dx5qFachd3A', '7NOSDKb0HlU', '5yx6BWlEVcY', 'jfKfPfyJRdk'];
      if (!this.hasTriedFallback) {
        this.hasTriedFallback = true;
        const nextId = fallbacks.find(id => id !== this.currentVideoId) || 'Dx5qFachd3A';
        console.log('Switching to reliable café fallback track:', nextId);
        this.loadVideo(nextId, 'Cozy Café Lofi Beats ☕✨');
        return;
      }
      const statusText = document.getElementById('musicStatusText');
      if (statusText) {
        statusText.textContent = 'ไม่สามารถเล่นวิดีโอนี้ได้';
      }
    }

    setupAutoplayListener() {
      if (!this.config || !this.config.autoplay) return;

      const unlockAudio = () => {
        this.hasUserInteracted = true;
        this.pendingPlay = true;
        if (this.player && typeof this.player.playVideo === 'function') {
          try {
            const vol = typeof this.config.volume === 'number' ? Math.max(50, this.config.volume) : 65;
            if (typeof this.player.unMute === 'function') {
              this.player.unMute();
            }
            if (typeof this.player.setVolume === 'function') {
              this.player.setVolume(vol);
            }
            this.player.playVideo();
            this.isPlaying = true;
            this.isMuted = false;
            this.updateMuteUI();
            this.updateUI(true);
            removeListeners();
          } catch (e) {
            console.warn('unlockAudio error:', e);
          }
        }
      };

      const events = [
        'click',
        'touchstart',
        'touchend',
        'pointerdown',
        'pointerup',
        'keydown',
        'scroll',
        'wheel',
        'mousemove'
      ];

      const removeListeners = () => {
        events.forEach(evt => {
          window.removeEventListener(evt, unlockAudio, true);
          document.removeEventListener(evt, unlockAudio, true);
        });
      };

      this._removeUnlockListeners = removeListeners;

      events.forEach(evt => {
        window.addEventListener(evt, unlockAudio, { capture: true, passive: true });
        document.addEventListener(evt, unlockAudio, { capture: true, passive: true });
      });
    }

    reloadConfig() {
      this.loadConfig();
      if (!this.config || !this.config.enabled) {
        this.pause();
        return;
      }
      const newVid = extractYouTubeId(this.config.youtubeUrl);
      if (newVid && newVid !== this.currentVideoId) {
        this.loadVideo(newVid, this.config.title);
      } else if (!this.isPlaying && this.config.autoplay) {
        this.play();
      }
    }

    loadVideo(videoId, title) {
      this.currentVideoId = videoId;
      if (title) {
        const titleEl = document.getElementById('musicTrackTitle');
        if (titleEl) {
          titleEl.textContent = title;
          titleEl.setAttribute('title', title);
        }
      }
      if (this.player && typeof this.player.loadVideoById === 'function') {
        try {
          this.player.loadVideoById(videoId);
          this.play();
        } catch (e) {
          console.warn('Error loading video by ID:', e);
        }
      }
    }

    play() {
      this.hasUserInteracted = true;
      if (!this.player || typeof this.player.playVideo !== 'function') {
        this.pendingPlay = true;
        return;
      }
      try {
        const vol = typeof this.config.volume === 'number' ? Math.max(50, this.config.volume) : 65;
        if (typeof this.player.unMute === 'function') {
          this.player.unMute();
        }
        if (typeof this.player.setVolume === 'function') {
          this.player.setVolume(vol);
        }
        this.player.playVideo();
        this.isPlaying = true;
        this.isMuted = false;
        this.updateMuteUI();
        this.updateUI(true);

        if (typeof this._removeUnlockListeners === 'function') {
          this._removeUnlockListeners();
        }
      } catch (e) {
        console.warn('Error playing BGM:', e);
      }
    }

    pause() {
      if (!this.player || typeof this.player.pauseVideo !== 'function') return;
      try {
        this.player.pauseVideo();
        this.isPlaying = false;
        this.updateUI(false);
      } catch (e) {
        console.warn('Error pausing BGM:', e);
      }
    }

    toggle() {
      if (this.isPlaying) {
        this.pause();
      } else {
        this.play();
      }
    }

    toggleMute() {
      if (!this.player) return;
      try {
        const isCurrentlyMuted = typeof this.player.isMuted === 'function' ? this.player.isMuted() : this.isMuted;
        if (isCurrentlyMuted) {
          this.player.unMute();
          const vol = typeof this.config.volume === 'number' ? this.config.volume : 50;
          this.player.setVolume(vol);
          this.isMuted = false;
        } else {
          this.player.mute();
          this.isMuted = true;
        }
        this.updateMuteUI();
      } catch (e) {}
    }

    setVolume(vol) {
      if (!this.player || typeof this.player.setVolume !== 'function') return;
      try {
        this.player.setVolume(vol);
        this.config.volume = vol;
      } catch (e) {}
    }

    updateUI(playing) {
      const widget = document.getElementById('cafeMusicWidget');
      const disc = document.getElementById('musicDisc');
      const wave = document.getElementById('musicBarsWave');
      const btnPlay = document.getElementById('btnMusicPlay');
      const statusText = document.getElementById('musicStatusText');
      const navBtn = document.getElementById('bgmNavToggleBtn');

      if (navBtn) {
        if (playing) {
          navBtn.classList.add('is-playing');
          navBtn.style.color = '#E24B70';
          navBtn.style.borderColor = '#FFB7C5';
          navBtn.style.background = '#FFF0F4';
          navBtn.setAttribute('title', 'พักเพลงคาเฟ่ (BGM)');
        } else {
          navBtn.classList.remove('is-playing');
          navBtn.style.color = '';
          navBtn.style.borderColor = '';
          navBtn.style.background = '';
          navBtn.setAttribute('title', 'เล่นเพลงคาเฟ่ (BGM)');
        }
      }

      if (!widget) return;

      if (playing) {
        widget.classList.add('is-playing');
        if (disc) disc.classList.add('spinning');
        if (wave) wave.classList.add('animating');
        if (btnPlay) {
          btnPlay.innerHTML = '<i class="fa-solid fa-pause"></i>';
          btnPlay.setAttribute('title', 'พักเพลง');
        }
        if (statusText) statusText.textContent = 'กำลังบรรเลง ☕✨';
      } else {
        widget.classList.remove('is-playing');
        if (disc) disc.classList.remove('spinning');
        if (wave) wave.classList.remove('animating');
        if (btnPlay) {
          btnPlay.innerHTML = '<i class="fa-solid fa-play"></i>';
          btnPlay.setAttribute('title', 'เล่นเพลง');
        }
        if (statusText) statusText.textContent = this.hasUserInteracted ? 'พักเพลงชั่วคราว' : 'กำลังเริ่มเล่นเพลง ☕✨';
      }
    }

    updateMuteUI() {
      const btnMute = document.getElementById('btnMusicMute');
      const statusText = document.getElementById('musicStatusText');
      if (!btnMute) return;
      if (this.isMuted) {
        btnMute.innerHTML = '<i class="fa-solid fa-volume-xmark"></i>';
        btnMute.setAttribute('title', 'เปิดเสียงเพลง');
        if (statusText && this.isPlaying) statusText.textContent = 'ปิดเสียงอยู่ (แตะเพื่อเปิด)';
      } else {
        btnMute.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
        btnMute.setAttribute('title', 'ปิดเสียงเพลง');
        if (statusText && this.isPlaying) statusText.textContent = 'กำลังบรรเลง ☕✨';
      }
    }

    createWidgetDOM() {
      if (document.getElementById('cafeMusicWidget')) return;

      const title = (this.config && this.config.title) || 'Allensama Café Lofi BGM ☕✨';

      const widget = document.createElement('aside');
      widget.className = 'cafe-music-widget';
      widget.id = 'cafeMusicWidget';
      widget.setAttribute('aria-label', 'เครื่องเล่นเพลงประจำร้าน Allensama Café');

      widget.innerHTML = `
        <div class="music-disc-wrap" id="musicDiscWrap" title="คลิกเพื่อเล่น / พักเพลงคาเฟ่ ☕🎵">
          <div class="music-disc" id="musicDisc">
            <span class="disc-groove"></span>
            <span class="disc-center"><i class="fa-solid fa-music"></i></span>
          </div>
          <div class="music-bars-wave" id="musicBarsWave">
            <span class="bar b1"></span>
            <span class="bar b2"></span>
            <span class="bar b3"></span>
            <span class="bar b4"></span>
          </div>
        </div>

        <div class="music-info-panel" id="musicInfoPanel">
          <div class="music-meta">
            <div class="music-title" id="musicTrackTitle" title="${title}">${title}</div>
            <span class="music-badge-status" id="musicStatusText">กำลังเริ่มเล่นเพลง ☕✨</span>
          </div>
          <div class="music-controls">
            <button type="button" class="btn-music-play" id="btnMusicPlay" title="เล่นเพลง">
              <i class="fa-solid fa-play"></i>
            </button>
            <button type="button" class="btn-music-mute" id="btnMusicMute" title="ปิดเสียง">
              <i class="fa-solid fa-volume-high"></i>
            </button>
            <button type="button" class="btn-music-collapse" id="btnMusicCollapse" title="ย่อ / ขยาย">
              <i class="fa-solid fa-chevron-left"></i>
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(widget);

      // Event bindings
      const discWrap = document.getElementById('musicDiscWrap');
      const btnPlay = document.getElementById('btnMusicPlay');
      const btnMute = document.getElementById('btnMusicMute');
      const btnCollapse = document.getElementById('btnMusicCollapse');

      if (discWrap) {
        discWrap.addEventListener('click', () => {
          if (widget.classList.contains('is-collapsed')) {
            widget.classList.remove('is-collapsed');
            this.play();
          } else {
            this.toggle();
          }
        });
      }

      if (btnPlay) {
        btnPlay.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggle();
        });
      }

      if (btnMute) {
        btnMute.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggleMute();
        });
      }

      const navBtn = document.getElementById('bgmNavToggleBtn');
      if (navBtn) {
        navBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.toggle();
        });
      }

      if (btnCollapse) {
        btnCollapse.addEventListener('click', (e) => {
          e.stopPropagation();
          widget.classList.toggle('is-collapsed');
        });
      }
    }
  }

  // Export to window
  window.CafeBGM = CafeBGMManager;
  window.extractYouTubeId = extractYouTubeId;

  // Auto initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      window.cafeBgm = new CafeBGMManager();
    });
  } else {
    window.cafeBgm = new CafeBGMManager();
  }
})();
