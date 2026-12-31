(function () {
  "use strict";

  const STORAGE_KEY = "ididit_daily_count_v1";

  const counterBadge = document.getElementById("counter-badge");
  const counterText = document.getElementById("counter-text");
  const statusSub = document.getElementById("status-sub");
  const didItBtn = document.getElementById("did-it-btn");
  const toastSlot = document.getElementById("toast-slot");
  const resetBtn = document.getElementById("reset-btn");
  const installBtn = document.getElementById("install-btn");
  const mascot = document.getElementById("mascot");
  const pupils = Array.from(document.querySelectorAll(".pupil"));
  const canvas = document.getElementById("fx-canvas");
  const ctx = canvas.getContext("2d");

  function setCookie(name, value, days) {
    try {
      const expires = new Date(Date.now() + days * 864e5).toUTCString();
      document.cookie = name + "=" + encodeURIComponent(value) + "; expires=" + expires + "; path=/; SameSite=Lax";
    } catch (e) {}
  }

  function getCookie(name) {
    try {
      const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
      return match ? decodeURIComponent(match[2]) : null;
    } catch (e) {
      return null;
    }
  }

  function loadCount() {
    let val = NaN;
    try {
      const ls = localStorage.getItem(STORAGE_KEY);
      if (ls !== null) val = parseInt(ls, 10);
    } catch (e) {}

    if (Number.isNaN(val)) {
      const ck = getCookie(STORAGE_KEY);
      if (ck !== null) val = parseInt(ck, 10);
    }

    return (!Number.isNaN(val) && val > 0) ? val : 0;
  }

  let count = loadCount();

  function saveCount() {
    try {
      localStorage.setItem(STORAGE_KEY, String(count));
    } catch (e) {}
    setCookie(STORAGE_KEY, String(count), 365);
  }

  function renderCount(animate) {
    if (count === 0) {
      counterText.textContent = "not done yet";
      counterBadge.classList.remove("is-counted");
      statusSub.textContent = "Tap the button to start";
    } else {
      counterText.textContent = String(count);
      counterBadge.classList.add("is-counted");
      statusSub.textContent = count === 1 ? "Completed 1 time" : `Completed ${count} times`;
    }

    if (animate) {
      counterBadge.classList.remove("pop");
      void counterBadge.offsetWidth;
      counterBadge.classList.add("pop");
    }
  }

  // Initial render + re-sync on app reopen / bfcache restore
  renderCount(false);
  window.addEventListener("pageshow", () => {
    count = loadCount();
    renderCount(false);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      count = loadCount();
      renderCount(false);
    }
  });

  // Floating "well done Sir" animation above button
  function showWellDone() {
    const el = document.createElement("span");
    el.className = "well-done-toast";
    el.textContent = "well done Sir";
    toastSlot.appendChild(el);
    setTimeout(() => el.remove(), 1550);
  }

  // Ripple on button press
  function spawnRipple(e) {
    const rect = didItBtn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement("span");
    ripple.className = "ripple";
    ripple.style.width = size + "px";
    ripple.style.height = size + "px";
    const clientX = e.clientX || (e.touches && e.touches[0] && e.touches[0].clientX) || (rect.left + rect.width / 2);
    const clientY = e.clientY || (e.touches && e.touches[0] && e.touches[0].clientY) || (rect.top + rect.height / 2);
    ripple.style.left = (clientX - rect.left - size / 2) + "px";
    ripple.style.top = (clientY - rect.top - size / 2) + "px";
    didItBtn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 580);
  }

  // Lightweight confetti burst
  let particles = [];
  let rafId = null;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function burstParticles(originX, originY) {
    const colors = ["#9be600", "#88a0f9", "#0c142c", "#ffffff", "#d9ff66"];
    for (let i = 0; i < 24; i++) {
      const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.4;
      const speed = 3 + Math.random() * 5.5;
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        size: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0.75 + Math.random() * 0.35
      });
    }
    if (!rafId) loopParticles();
  }

  function loopParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter((p) => p.alpha > 0.02);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16;
      p.alpha -= 0.025 / p.life;
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (particles.length) {
      rafId = requestAnimationFrame(loopParticles);
    } else {
      rafId = null;
    }
  }

  // Mascot happy bounce + occasional blink
  function bounceMascot() {
    mascot.classList.remove("happy");
    void mascot.offsetWidth;
    mascot.classList.add("happy");
  }

  setInterval(() => {
    if (Math.random() > 0.45) {
      mascot.classList.add("blink");
      setTimeout(() => mascot.classList.remove("blink"), 140);
    }
  }, 3200);

  // Pupils subtly look toward pointer
  window.addEventListener("pointermove", (e) => {
    pupils.forEach((pupil) => {
      const rect = pupil.parentElement.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 140));
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 140));
      pupil.style.transform = `translate(${dx * 6}px, ${dy * 5}px)`;
    });
  }, { passive: true });

  // Main button interaction
  didItBtn.addEventListener("click", (e) => {
    count += 1;
    saveCount();
    renderCount(true);
    showWellDone();
    spawnRipple(e);
    bounceMascot();

    if (navigator.vibrate) {
      try { navigator.vibrate(25); } catch (err) {}
    }

    const r = didItBtn.getBoundingClientRect();
    burstParticles(r.left + r.width / 2, r.top + r.height / 2);
  });

  // Reset button
  resetBtn.addEventListener("click", () => {
    count = 0;
    saveCount();
    renderCount(true);
  });

  // PWA Service Worker registration
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  // Android/Chrome "Install App" prompt handling
  let deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch (err) {}
    deferredPrompt = null;
    installBtn.hidden = true;
  });
})();
