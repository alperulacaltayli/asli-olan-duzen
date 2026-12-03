(() => {
  "use strict";

  const target = new Date("2026-12-18T00:00:00+03:00").getTime();
  const DAY = 24 * 60 * 60 * 1000;
  const fields = {
    days: document.getElementById("cosmic-days"),
    hours: document.getElementById("cosmic-hours"),
    minutes: document.getElementById("cosmic-minutes"),
    seconds: document.getElementById("cosmic-seconds")
  };
  const section = document.getElementById("cosmic-countdown");
  if (!section || Object.values(fields).some((field) => !field)) return;

  const pad = (value) => String(value).padStart(2, "0");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let stage = "";
  let redraw = () => {};
  let countdownInterval = 0;

  function applyStage(nextStage) {
    if (stage === nextStage) return;
    stage = nextStage;
    section.dataset.stage = nextStage;
    redraw();
  }

  function updateCountdown() {
    const remaining = Math.max(0, target - Date.now());
    const totalSeconds = Math.floor(remaining / 1000);

    fields.days.textContent = String(Math.floor(totalSeconds / 86400)).padStart(2, "0");
    fields.hours.textContent = pad(Math.floor((totalSeconds % 86400) / 3600));
    fields.minutes.textContent = pad(Math.floor((totalSeconds % 3600) / 60));
    fields.seconds.textContent = pad(totalSeconds % 60);

    const nextStage = remaining <= DAY ? "one"
      : remaining <= 5 * DAY ? "five"
      : remaining <= 10 * DAY ? "ten"
      : "distant";
    applyStage(nextStage);

    if (remaining <= 0 && countdownInterval) {
      window.clearInterval(countdownInterval);
      countdownInterval = 0;
    }
  }

  const canvas = document.getElementById("cosmic-countdown-canvas");
  const context = canvas && canvas.getContext("2d");
  if (!context) {
    updateCountdown();
    countdownInterval = window.setInterval(updateCountdown, 1000);
    return;
  }

  let width = 0;
  let height = 0;
  let particles = [];
  let fracturePieces = [];
  let animationFrame = 0;

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function makeShard() {
    const sides = Math.random() > 0.58 ? 5 : 4;
    const vertices = [];
    for (let i = 0; i < sides; i++) {
      const angle = -Math.PI / 2 + (i / sides) * Math.PI * 2 + randomBetween(-0.18, 0.18);
      const radius = randomBetween(0.58, 1.12);
      vertices.push({ x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
    }

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      size: randomBetween(9, 22),
      speed: randomBetween(0.035, 0.13),
      drift: randomBetween(-0.055, 0.055),
      alpha: randomBetween(0.48, 0.88),
      hue: [205, 225, 255, 278, 320][Math.floor(Math.random() * 5)],
      rotation: randomBetween(0, Math.PI * 2),
      spin: randomBetween(-0.0045, 0.0045),
      orbitAngle: randomBetween(0, Math.PI * 2),
      orbitSpeed: randomBetween(0.0017, 0.0052) * (Math.random() > 0.5 ? 1 : -1),
      orbitRadiusX: randomBetween(Math.max(105, width * 0.13), Math.max(150, width * 0.43)),
      orbitRadiusY: randomBetween(Math.max(85, height * 0.16), Math.max(120, height * 0.43)),
      vertices
    };
  }

  function makeFracturePieces() {
    const centerX = width * 0.5;
    const centerY = height * 0.5;
    const spreadX = Math.min(width * 0.24, 230);
    return Array.from({ length: 30 }, (_, index) => {
      const progress = index / 29;
      return {
        x: centerX + randomBetween(-spreadX, spreadX) + Math.sin(index * 1.9) * 26,
        y: height * 0.08 + progress * height * 0.84 + randomBetween(-18, 18),
        length: randomBetween(10, 54),
        width: randomBetween(0.8, 2.7),
        angle: randomBetween(-1.15, 1.15),
        alpha: randomBetween(0.48, 0.98),
        bendA: randomBetween(-3, 3),
        bendB: randomBetween(-2, 2),
        driftX: randomBetween(-0.075, 0.075),
        driftY: randomBetween(-0.055, 0.055),
        spin: randomBetween(-0.0011, 0.0011),
        hue: Math.random() > 0.55 ? 275 : 345
      };
    });
  }

  function resize() {
    const rect = section.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(42, Math.max(18, Math.round((width * height) / 23000)));
    particles = Array.from({ length: count }, makeShard);
    fracturePieces = makeFracturePieces();
    redraw();
  }

  function drawBlackHole() {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const radius = Math.min(width * 0.19, height * 0.28, 270);

    context.save();
    const core = context.createRadialGradient(cx, cy, radius * 0.08, cx, cy, radius * 1.8);
    core.addColorStop(0, "rgba(2, 1, 9, 0.94)");
    core.addColorStop(0.42, "rgba(5, 2, 17, 0.78)");
    core.addColorStop(0.76, "rgba(20, 7, 39, 0.24)");
    core.addColorStop(1, "rgba(20, 7, 39, 0)");
    context.fillStyle = core;
    context.fillRect(cx - radius * 1.9, cy - radius * 1.9, radius * 3.8, radius * 3.8);

    for (let i = 0; i < 3; i++) {
      context.beginPath();
      context.ellipse(cx, cy, radius * (1.06 + i * 0.2), radius * (0.39 + i * 0.1), -0.12, 0, Math.PI * 2);
      context.strokeStyle = "rgba(200, 148, 255, " + (0.26 - i * 0.055) + ")";
      context.lineWidth = 1.1 - i * 0.2;
      context.shadowColor = "rgba(186, 94, 255, 0.9)";
      context.shadowBlur = 17 - i * 3;
      context.stroke();
    }
    context.restore();
  }

  function drawTethers() {
    const limit = Math.min(340, Math.max(190, width * 0.24));
    const connected = new Set();
    context.save();
    context.lineWidth = stage === "five" ? 0.9 : 1.1;
    context.shadowColor = "rgba(255, 95, 170, 0.8)";
    context.shadowBlur = 10;

    particles.forEach((a, i) => {
      const nearest = particles
        .map((b, j) => ({ b, j, distance: Math.hypot(b.x - a.x, b.y - a.y) }))
        .filter((entry) => entry.j !== i && entry.distance < limit)
        .sort((first, second) => first.distance - second.distance)
        .slice(0, 2);

      nearest.forEach(({ b, j, distance }) => {
        const key = [Math.min(i, j), Math.max(i, j)].join(":");
        if (connected.has(key)) return;
        connected.add(key);

        const alpha = (1 - distance / limit) * (stage === "five" ? 0.27 : 0.43);
        const tether = context.createLinearGradient(a.x, a.y, b.x, b.y);
        tether.addColorStop(0, "rgba(255, 190, 230, " + alpha + ")");
        tether.addColorStop(0.5, "rgba(195, 143, 255, " + (alpha * 0.95) + ")");
        tether.addColorStop(1, "rgba(255, 100, 130, " + alpha + ")");
        context.strokeStyle = tether;
        context.beginPath();
        context.moveTo(a.x, a.y);
        context.lineTo(b.x, b.y);
        context.stroke();
      });
    });
    context.restore();
  }

  function drawShard(particle) {
    const size = particle.size * (stage === "ten" ? 1.42 : stage === "five" ? 1.5 : stage === "one" ? 1.38 : 1);
    const hue = stage === "ten" ? 345 + (particle.hue % 28)
      : stage === "five" ? 270 + (particle.hue % 70)
      : stage === "one" ? 295 + (particle.hue % 65)
      : particle.hue;

    context.save();
    context.translate(particle.x, particle.y);
    context.rotate(particle.rotation);
    context.globalAlpha = particle.alpha;
    context.shadowColor = "hsla(" + hue + ", 100%, 78%, .9)";
    context.shadowBlur = stage === "one" ? 20 : 15;

    context.beginPath();
    particle.vertices.forEach((point, index) => {
      const x = point.x * size * 1.25;
      const y = point.y * size * 1.25;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.closePath();

    const glass = context.createLinearGradient(-size, -size, size, size);
    glass.addColorStop(0, "hsla(" + hue + ", 100%, 94%, .34)");
    glass.addColorStop(0.38, "hsla(" + hue + ", 88%, 70%, .11)");
    glass.addColorStop(1, "rgba(135, 160, 255, .025)");
    context.fillStyle = glass;
    context.fill();
    context.strokeStyle = "hsla(" + hue + ", 100%, 91%, .82)";
    context.lineWidth = 1.05;
    context.stroke();

    context.globalAlpha = particle.alpha * 0.72;
    context.beginPath();
    context.moveTo(-size * 0.48, -size * 0.32);
    context.lineTo(size * 0.42, size * 0.16);
    context.lineTo(size * 0.06, size * 0.48);
    const facet = context.createLinearGradient(-size, -size, size, size);
    facet.addColorStop(0, "rgba(255,255,255,.9)");
    facet.addColorStop(0.55, "hsla(" + hue + ",100%,82%,.18)");
    facet.addColorStop(1, "rgba(255,255,255,.04)");
    context.strokeStyle = facet;
    context.lineWidth = 0.8;
    context.stroke();

    context.beginPath();
    context.moveTo(-size * 0.34, -size * 0.58);
    context.lineTo(size * 0.58, -size * 0.16);
    context.strokeStyle = "rgba(255,255,255,.62)";
    context.lineWidth = 0.65;
    context.stroke();
    context.restore();
  }

  function drawBrokenRift() {
    context.save();
    for (const piece of fracturePieces) {
      if (!reducedMotion) {
        piece.x += piece.driftX;
        piece.y += piece.driftY;
        piece.angle += piece.spin;
        if (piece.x < -60) piece.x = width + 60;
        if (piece.x > width + 60) piece.x = -60;
        if (piece.y < -60) piece.y = height + 60;
        if (piece.y > height + 60) piece.y = -60;
      }
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.angle);
      context.globalAlpha = piece.alpha;
      context.lineCap = "round";
      context.shadowColor = "rgba(245, 220, 255, .95)";
      context.shadowBlur = 20;
      context.strokeStyle = "rgba(255, 250, 255, .94)";
      context.lineWidth = piece.width;
      context.beginPath();
      context.moveTo(-piece.length * 0.5, 0);
      context.lineTo(-piece.length * 0.12, piece.bendA);
      context.lineTo(piece.length * 0.22, piece.bendB);
      context.lineTo(piece.length * 0.5, 0);
      context.stroke();

      context.shadowBlur = 15;
      context.strokeStyle = "hsla(" + piece.hue + ", 100%, 83%, .72)";
      context.lineWidth = piece.width * 2.1;
      context.beginPath();
      context.moveTo(-piece.length * 0.24, 1);
      context.lineTo(piece.length * 0.12, -1);
      context.stroke();
      context.restore();
    }
    context.restore();
  }

  function draw() {
    if (!width || !height) return;
    context.clearRect(0, 0, width, height);

    if (stage === "five") drawBlackHole();
    if (stage === "ten" || stage === "five") drawTethers();

    for (const particle of particles) {
      if (!reducedMotion && stage !== "one") {
        if (stage === "five") {
          particle.orbitAngle += particle.orbitSpeed;
          const targetX = width * 0.5 + Math.cos(particle.orbitAngle) * particle.orbitRadiusX;
          const targetY = height * 0.5 + Math.sin(particle.orbitAngle) * particle.orbitRadiusY;
          particle.x += (targetX - particle.x) * 0.026;
          particle.y += (targetY - particle.y) * 0.026;
          particle.rotation += particle.spin * 1.35;
        } else {
          const speedFactor = stage === "ten" ? 0.62 : 1;
          particle.y -= particle.speed * speedFactor;
          particle.x += particle.drift * (stage === "ten" ? 0.55 : 1);
          particle.rotation += particle.spin * (stage === "ten" ? 0.72 : 1);
          if (particle.y < -42) {
            particle.y = height + 30;
            particle.x = Math.random() * width;
          }
          if (particle.x < -45) particle.x = width + 35;
          if (particle.x > width + 45) particle.x = -35;
        }
      }
      drawShard(particle);
    }

    if (stage === "one") drawBrokenRift();
  }

  redraw = draw;
  resize();
  updateCountdown();

  if (!reducedMotion) {
    const animate = () => {
      draw();
      animationFrame = window.requestAnimationFrame(animate);
    };
    animationFrame = window.requestAnimationFrame(animate);
  }

  if (Date.now() < target) countdownInterval = window.setInterval(updateCountdown, 1000);
  if ("ResizeObserver" in window) {
    new ResizeObserver(resize).observe(section);
  } else {
    window.addEventListener("resize", resize, { passive: true });
  }

  window.addEventListener("pagehide", () => {
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    if (countdownInterval) window.clearInterval(countdownInterval);
  }, { once: true });
})();