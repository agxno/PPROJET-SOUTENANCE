(function () {
  "use strict";

  const canvas = document.getElementById("halftoneCanvas");
  const footer = document.getElementById("halftoneFooter");
  if (!canvas || !footer) return;
  const ctx = canvas.getContext("2d");

  const WORD = "LUMIÈRE";
  const HINT_TEXT = "Cliquez pour l'onde";
  
  const SPACING = 7;
  const RADIUS = 2.5; 
  const COLOR_BASE = "#888888"; 
  const COLOR_HOVER = "#C6A15B"; 

  let width = 0, height = 0;
  let dots = [];
  let mouse = { x: -9999, y: -9999, active: false };
  let isAnimating = false;

  function resize() {
    const rect = footer.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    width = rect.width;
    height = rect.height;
    
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);

    createDots();
    draw(); // Redessiner immédiatement après le redimensionnement
  }

  function createDots() {
    dots = [];
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = width;
    tempCanvas.height = height;
    const tCtx = tempCanvas.getContext("2d");

    let fontSize = height * 0.7;
    tCtx.font = `900 ${fontSize}px sans-serif`; 
    const textWidth = tCtx.measureText(WORD).width;
    
    if (textWidth > width * 0.8) {
      fontSize = fontSize * (width * 0.8) / textWidth;
      tCtx.font = `900 ${fontSize}px sans-serif`;
    }

    tCtx.textAlign = "center";
    tCtx.textBaseline = "middle";
    tCtx.fillStyle = "#fff";
    tCtx.fillText(WORD, width / 2, (height / 2) - 10);

    const imageData = tCtx.getImageData(0, 0, width, height).data;

    for (let y = 0; y < height; y += SPACING) {
      for (let x = 0; x < width; x += SPACING) {
        const index = (y * width + x) * 4;
        if (imageData[index + 3] > 128) {
          dots.push({
            x: x, y: y,
            baseX: x, baseY: y,
            currentX: x, currentY: y,
            heat: 0
          });
        }
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    let needsUpdate = false;

    for (let i = 0; i < dots.length; i++) {
      const dot = dots[i];
      let targetX = dot.baseX;
      let targetY = dot.baseY;
      let targetHeat = 0;

      if (mouse.active) {
        const dx = dot.baseX - mouse.x;
        const dy = dot.baseY - mouse.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 150) {
          const force = (1 - distance / 150) * 25;
          targetX += (dx / distance) * force;
          targetY += (dy / distance) * force;
          targetHeat = 1 - (distance / 150);
        }
      }

      if (Math.abs(dot.currentX - targetX) > 0.1 || Math.abs(dot.currentY - targetY) > 0.1 || Math.abs(dot.heat - targetHeat) > 0.01) {
        needsUpdate = true;
      }

      dot.currentX += (targetX - dot.currentX) * 0.15;
      dot.currentY += (targetY - dot.currentY) * 0.15;
      dot.heat += (targetHeat - dot.heat) * 0.1;

      const r = Math.floor(136 + (198 - 136) * dot.heat);
      const g = Math.floor(136 + (161 - 136) * dot.heat);
      const b = Math.floor(136 + (91 - 136) * dot.heat);

      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.beginPath();
      ctx.arc(dot.currentX, dot.currentY, RADIUS, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(HINT_TEXT.toUpperCase(), width / 2, height - 10);

    if (needsUpdate || mouse.active) {
      requestAnimationFrame(draw);
    } else {
      isAnimating = false;
    }
  }

  window.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    if (e.clientY >= rect.top && e.clientY <= rect.bottom) {
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
      
      if (!isAnimating) {
        isAnimating = true;
        draw();
      }
    } else {
      if (mouse.active) {
        mouse.active = false;
        if (!isAnimating) {
          isAnimating = true;
          draw();
        }
      }
    }
  });

  window.addEventListener("mouseout", () => {
    mouse.active = false;
  });

  // C'EST ICI LA MAGIE : Le ResizeObserver surveille la taille du footer
  if (window.ResizeObserver) {
    const resizeObserver = new ResizeObserver(() => {
      // Dès que la taille change (ex: ouverture/fermeture de l'inspecteur), on redessine
      resize();
    });
    resizeObserver.observe(footer);
  } else {
    // Fallback pour les vieux navigateurs
    window.addEventListener("resize", resize);
    setTimeout(resize, 100);
  }

  // Premier lancement
  setTimeout(resize, 100);
})();