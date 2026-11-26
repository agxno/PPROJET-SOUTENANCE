/* AirlockHero — port vanilla JS du composant React.
   Scrubbing vidéo au scroll, lock du body, release en fin de scrub,
   reprise du lock en remontant, respect de prefers-reduced-motion.
   + redirection vers l'accueil en fin de scrub ou au clic "Passer". */
(function () {
  "use strict";

  const KEY_STEPS = {
    ArrowDown: 140,
    ArrowUp: -140,
    PageDown: 700,
    PageUp: -700,
    " ": 700,
    End: Number.MAX_SAFE_INTEGER,
    Home: Number.MIN_SAFE_INTEGER,
  };

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  function initAirlock(root) {
    const video = root.querySelector("[data-airlock-video]");
    const titleEl = root.querySelector("[data-airlock-title]");
    const hintEl = root.querySelector("[data-airlock-hint]");
    const taglineEl = root.querySelector("[data-airlock-tagline]");
    const barEl = root.querySelector("[data-airlock-bar]");
    const scrimEl = root.querySelector("[data-airlock-scrim]");
    const skipBtn = root.querySelector("[data-airlock-skip]");

    if (!video) return;

    const scrubDistance = Number(root.dataset.scrub || 1800);
    const holdDistance = Number(root.dataset.hold || 600);
    const totalDistance = scrubDistance + holdDistance;
    const scrubShare = scrubDistance / totalDistance;
    const redirectUrl = root.dataset.redirect || "/";
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let duration = 0;
    let rafId = 0;
    let target = 0;
    let shown = 0;
    let moved = false;
    let seeking = false;
    let queued = null;
    let locked = false;
    let lockedY = 0;
    let touchY = 0;
    let released = false;
    let lastY = 0;
    let redirected = false;

    function goToAccueil() {
      if (redirected) return;
      redirected = true;
      window.location.href = redirectUrl;
    }

    /* --- Seek --- */
    function seekTo(t) {
      if (seeking) { queued = t; return; }
      seeking = true;
      video.currentTime = t;
    }
    function onSeeked() {
      seeking = false;
      if (queued !== null) {
        const t = queued; queued = null;
        seeking = true;
        video.currentTime = t;
      }
    }

    /* --- Paint --- */
    function paint(p) {
      const videoP = clamp(p / scrubShare, 0, 1);
      if (duration > 0) seekTo(Math.min(videoP * duration, duration - 0.04));

      const titleAlpha = 1 - clamp(videoP / 0.35, 0, 1);
      const taglineAlpha = clamp((videoP - 0.82) / 0.18, 0, 1);

      video.style.transform = `scale(${1 + videoP * 0.06})`;
      if (scrimEl) scrimEl.style.opacity = String(Math.max(titleAlpha, taglineAlpha));
      if (titleEl) {
        titleEl.style.opacity = String(titleAlpha);
        titleEl.style.transform = `translateY(${(1 - titleAlpha) * -24}px) scale(${0.96 + titleAlpha * 0.04})`;
        titleEl.style.filter = `blur(${(1 - titleAlpha) * 10}px)`;
      }
      if (hintEl) hintEl.style.opacity = moved ? "0" : "1";
      if (taglineEl) {
        taglineEl.style.opacity = String(taglineAlpha);
        taglineEl.style.transform = `translateY(${(1 - taglineAlpha) * 20}px) scale(${0.97 + taglineAlpha * 0.03})`;
        taglineEl.style.filter = `blur(${(1 - taglineAlpha) * 8}px)`;
      }
      if (barEl) barEl.style.transform = `scaleX(${p})`;
    }

    /* --- Lock --- */
    function engageLock() {
      if (locked) return;
      locked = true; released = false;
      lockedY = window.scrollY;
      const b = document.body.style;
      b.position = "fixed";
      b.top = `-${lockedY}px`;
      b.left = "0"; b.right = "0"; b.width = "100%";
    }
    function releaseLock() {
      if (!locked) return;
      locked = false;
      const y = lockedY;
      const b = document.body.style;
      b.position = ""; b.top = ""; b.left = ""; b.right = ""; b.width = "";
      window.scrollTo(0, y);
      released = true; lastY = y;
    }

    function release() {
      target = shown = 1; moved = true;
      paint(1); releaseLock();
    }

    if (skipBtn) {
      skipBtn.addEventListener("click", () => {
        release();
        goToAccueil();
      });
    }

    /* --- Consume input --- */
    function consume(deltaY) {
      if (!locked) return false;
      if (target >= 1 && shown > 0.98 && deltaY > 0) {
        releaseLock();
        goToAccueil();
        return false;
      }
      target = clamp(target + deltaY / totalDistance, 0, 1);
      if (target > 0.001) moved = true;
      return true;
    }

    /* --- Input handlers --- */
    const onWheel = (e) => { if (consume(e.deltaY)) e.preventDefault(); };
    const onTouchStart = (e) => { touchY = e.touches[0]?.clientY ?? 0; };
    const onTouchMove = (e) => {
      const y = e.touches[0]?.clientY ?? touchY;
      const deltaY = touchY - y; touchY = y;
      if (consume(deltaY)) e.preventDefault();
    };
    const onKeyDown = (e) => {
      const step = KEY_STEPS[e.key];
      if (step === undefined) return;
      if (consume(step)) e.preventDefault();
    };
    const onScroll = () => {
      if (locked || !released) return;
      const y = window.scrollY;
      const climbing = y < lastY;
      lastY = y;
      if (climbing && y <= root.offsetTop) {
        target = shown = 1; paint(1); engageLock();
      }
    };

    /* --- Load --- */
    function onLoadedData() {
      duration = video.duration || 0;
      video.style.opacity = "1";
      if (reduceMotion) { target = shown = 1; moved = true; paint(1); }
    }

    video.addEventListener("loadeddata", onLoadedData);
    video.addEventListener("seeked", onSeeked);

    if (!reduceMotion) {
      if (window.scrollY <= root.offsetTop + 1) engageLock();
      window.addEventListener("wheel", onWheel, { passive: false });
      window.addEventListener("touchstart", onTouchStart, { passive: true });
      window.addEventListener("touchmove", onTouchMove, { passive: false });
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("scroll", onScroll, { passive: true });

      const frame = () => {
        shown += (target - shown) * 0.18;
        paint(shown);
        rafId = requestAnimationFrame(frame);
      };
      rafId = requestAnimationFrame(frame);
    } else {
      if (skipBtn) skipBtn.style.opacity = "1";
    }

    /* --- Cleanup --- */
    root._airlockDestroy = () => {
      video.removeEventListener("loadeddata", onLoadedData);
      video.removeEventListener("seeked", onSeeked);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(rafId);
      releaseLock();
    };
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-airlock]").forEach(initAirlock);
  });
})();