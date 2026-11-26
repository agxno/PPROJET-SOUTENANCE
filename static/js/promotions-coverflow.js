(function () {
  "use strict";
  const stage = document.getElementById("cfStage");
  if (!stage) return;
  const cards = Array.from(stage.querySelectorAll(".cf-card"));
  if (cards.length === 0) return;

  let currentIndex = Math.floor(cards.length / 2);
  const prevBtn = document.getElementById("cfPrev");
  const nextBtn = document.getElementById("cfNext");

  function layout() {
    cards.forEach((card, i) => {
      const offset = i - currentIndex;
      const abs = Math.abs(offset);
      card.style.setProperty("--cf-x", `${offset * 140}px`);
      card.style.setProperty("--cf-z", `${abs * -180}px`);
      card.style.setProperty("--cf-ry", `${offset * -32}deg`);
      card.style.setProperty("--cf-s", Math.max(0.62, 1 - abs * 0.18));
      card.style.opacity = Math.max(0.15, 1 - abs * 0.35);
      card.style.zIndex = 100 - abs;
      card.classList.toggle("is-active", offset === 0);
    });
    if (prevBtn) prevBtn.disabled = currentIndex === 0;
    if (nextBtn) nextBtn.disabled = currentIndex === cards.length - 1;
  }

  function goTo(index) {
    currentIndex = Math.max(0, Math.min(cards.length - 1, index));
    layout();
  }

  if (prevBtn) prevBtn.addEventListener("click", () => goTo(currentIndex - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => goTo(currentIndex + 1));
  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") goTo(currentIndex - 1);
    if (e.key === "ArrowRight") goTo(currentIndex + 1);
  });
  layout();
})();