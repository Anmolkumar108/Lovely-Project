/**
 * Animations & Visual Effects Module
 * - Canvas Starfield + Floating Particles + Gentle Celebration Confetti
 * - GSAP Scene Transitions (with native fallback)
 * - Syntax-Highlighted Romantic Code Typewriter
 */

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Ambient Starfield, Floating Bokeh Particles, and Celebration Sparkles
 */
export class StarfieldEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.stars = [];
    this.particles = [];
    this.confetti = [];
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.rafId = null;
    this.time = 0;
    this.boundResize = () => this.resize();
  }

  init() {
    if (!this.ctx) return;
    this.resize();
    window.addEventListener("resize", this.boundResize);

    if (prefersReducedMotion()) {
      this.drawFrame(0);
      return;
    }

    const loop = (timestamp) => {
      this.time = timestamp * 0.001;
      this.drawFrame(this.time);
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  destroy() {
    window.removeEventListener("resize", this.boundResize);
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.populate();
  }

  populate() {
    const area = this.width * this.height;
    const starCount = Math.min(140, Math.max(48, Math.floor(area / 11500)));
    const particleCount = Math.min(34, Math.max(14, Math.floor(area / 45000)));

    this.stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      radius: 0.6 + Math.random() * 1.4,
      baseAlpha: 0.25 + Math.random() * 0.6,
      twinkleSpeed: 0.6 + Math.random() * 1.6,
      twinklePhase: Math.random() * Math.PI * 2,
      tint: Math.random() > 0.7 ? "200, 169, 232" : "255, 255, 255",
    }));

    this.particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      radius: 1.5 + Math.random() * 3.2,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -0.12 - Math.random() * 0.25,
      alpha: 0.12 + Math.random() * 0.28,
      tint: Math.random() > 0.45 ? "241, 154, 189" : "200, 169, 232",
    }));
  }

  /**
   * Gentle rose, lavender & warm white celebration particles for Ending A
   */
  burstCelebration() {
    if (prefersReducedMotion()) return;
    const palette = ["#F19ABD", "#C8A9E8", "#FFFFFF", "#F8C8DC"];
    const count = 75;
    const originX = this.width * 0.5;
    const originY = this.height * 0.48;

    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 1.4 + Math.random() * 3.8;
      this.confetti.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.8,
        size: 3 + Math.random() * 4.5,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.1,
        alpha: 0.95,
        color: palette[i % palette.length],
        isCircle: i % 3 === 0,
      });
    }
  }

  drawFrame(t) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Twinkling stars
    for (const star of this.stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(t * star.twinkleSpeed + star.twinklePhase);
      const alpha = star.baseAlpha * (0.55 + 0.45 * twinkle);
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${star.tint}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    // Floating glowing particles
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;

      if (p.y < -12) p.y = this.height + 12;
      if (p.x < -12) p.x = this.width + 12;
      if (p.x > this.width + 12) p.x = -12;

      const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 2.8);
      grad.addColorStop(0, `rgba(${p.tint}, ${p.alpha})`);
      grad.addColorStop(1, `rgba(${p.tint}, 0)`);

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 2.8, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    }

    // Optional celebration confetti (Ending A)
    if (this.confetti.length > 0) {
      for (let i = this.confetti.length - 1; i >= 0; i -= 1) {
        const c = this.confetti[i];
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.045;
        c.vx *= 0.992;
        c.rotation += c.rotSpeed;
        c.alpha -= 0.0055;

        if (c.alpha <= 0 || c.y > this.height + 30) {
          this.confetti.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, c.alpha);
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rotation);
        ctx.fillStyle = c.color;

        if (c.isCircle) {
          ctx.beginPath();
          ctx.arc(0, 0, c.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-c.size * 0.5, -c.size * 0.3, c.size, c.size * 0.6);
        }
        ctx.restore();
      }
    }
  }
}

/**
 * Smooth scene exit animation (GSAP or native fallback)
 */
export function animateSceneOut(sceneEl) {
  return new Promise((resolve) => {
    if (!sceneEl) {
      resolve();
      return;
    }

    if (prefersReducedMotion()) {
      sceneEl.hidden = true;
      resolve();
      return;
    }

    if (window.gsap) {
      window.gsap.killTweensOf(sceneEl);
      window.gsap.killTweensOf(sceneEl.querySelectorAll(".reveal-item"));
      window.gsap.to(sceneEl, {
        opacity: 0,
        y: -14,
        duration: 0.4,
        ease: "power2.inOut",
        onComplete: () => {
          sceneEl.hidden = true;
          window.gsap.set(sceneEl, { clearProps: "opacity,transform" });
          resolve();
        },
      });
    } else {
      sceneEl.style.transition = "opacity 0.42s ease, transform 0.42s ease";
      sceneEl.style.opacity = "0";
      sceneEl.style.transform = "translateY(-12px)";
      window.setTimeout(() => {
        sceneEl.hidden = true;
        sceneEl.style.transition = "";
        sceneEl.style.opacity = "";
        sceneEl.style.transform = "";
        resolve();
      }, 430);
    }
  });
}

/**
 * Smooth scene enter animation with staggered .reveal-item elements
 */
export function animateSceneIn(sceneEl) {
  return new Promise((resolve) => {
    if (!sceneEl) {
      resolve();
      return;
    }

    sceneEl.hidden = false;
    sceneEl.scrollTop = 0;

    if (prefersReducedMotion()) {
      resolve();
      return;
    }

    const revealItems = sceneEl.querySelectorAll(".reveal-item");

    if (window.gsap) {
      window.gsap.fromTo(
        sceneEl,
        { opacity: 0 },
        { opacity: 1, duration: 0.45, ease: "power2.out" }
      );

      if (revealItems.length > 0) {
        window.gsap.fromTo(
          revealItems,
          { opacity: 0, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.72,
            stagger: 0.14,
            ease: "power3.out",
            clearProps: "transform",
            onComplete: resolve,
          }
        );
      } else {
        window.setTimeout(resolve, 460);
      }
    } else {
      sceneEl.classList.add("scene-fade-in");
      window.setTimeout(() => {
        sceneEl.classList.remove("scene-fade-in");
        resolve();
      }, 750);
    }
  });
}

/**
 * Tokenized Romantic Python Confession Typewriter (Scene 04)
 */
const CONFESSION_TOKENS = [
  { text: "class", cls: "tok-kw" },
  { text: " " },
  { text: "MyFeelings", cls: "tok-cls" },
  { text: ":", cls: "tok-op" },
  { text: "\n    " },
  { text: "for_whom", cls: "tok-attr" },
  { text: " = ", cls: "tok-op" },
  { text: '"Divya Vishwakarma ❤️"', cls: "tok-str" },
  { text: "\n    " },
  { text: "vibe", cls: "tok-attr" },
  { text: " = ", cls: "tok-op" },
  { text: '"Pure, genuine & caring"', cls: "tok-str" },
  { text: "\n    " },
  { text: "favorite_moment", cls: "tok-attr" },
  { text: " = ", cls: "tok-op" },
  { text: '"Every time you smile"', cls: "tok-str" },
  { text: "\n    " },
  { text: "pressure", cls: "tok-attr" },
  { text: " = ", cls: "tok-op" },
  { text: "None", cls: "tok-kw" },
  { text: "  " },
  { text: "# Your comfort always comes first", cls: "tok-comment" },
  { text: "\n\n    " },
  { text: "def", cls: "tok-kw" },
  { text: " " },
  { text: "ask", cls: "tok-fn" },
  { text: "(", cls: "tok-op" },
  { text: "self", cls: "tok-self" },
  { text: "):", cls: "tok-op" },
  { text: "\n        " },
  { text: "return", cls: "tok-kw" },
  { text: " " },
  { text: '"Can I be the reason behind your smile, starting today?"', cls: "tok-str" },
];

export class CodeTypewriter {
  constructor(codeEl, lineNumbersEl, cursorEl, onComplete) {
    this.codeEl = codeEl;
    this.lineNumbersEl = lineNumbersEl;
    this.cursorEl = cursorEl;
    this.onComplete = onComplete;
    this.timerId = null;
    this.isFinished = false;
    this.tokenIndex = 0;
    this.charIndex = 0;
    this.currentSpan = null;
    this.lineCount = 1;
  }

  reset() {
    this.stop();
    this.isFinished = false;
    this.tokenIndex = 0;
    this.charIndex = 0;
    this.currentSpan = null;
    this.lineCount = 1;
    this.codeEl.textContent = "";
    this.lineNumbersEl.innerHTML = "";
    this.appendLineNumber(1);
    this.cursorEl.classList.remove("is-done");
  }

  start() {
    this.reset();
    if (prefersReducedMotion()) {
      this.completeImmediately();
      return;
    }
    this.tick();
  }

  stop() {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  appendLineNumber(num) {
    const lineEl = document.createElement("span");
    lineEl.textContent = String(num);
    this.lineNumbersEl.appendChild(lineEl);
  }

  appendChar(ch, cls) {
    if (cls) {
      if (!this.currentSpan || this.currentSpan.className !== cls) {
        this.currentSpan = document.createElement("span");
        this.currentSpan.className = cls;
        this.codeEl.appendChild(this.currentSpan);
      }
      this.currentSpan.appendChild(document.createTextNode(ch));
    } else {
      this.currentSpan = null;
      this.codeEl.appendChild(document.createTextNode(ch));
    }

    if (ch === "\n") {
      this.lineCount += 1;
      this.appendLineNumber(this.lineCount);
    }
  }

  tick() {
    if (this.tokenIndex >= CONFESSION_TOKENS.length) {
      this.finish();
      return;
    }

    const token = CONFESSION_TOKENS[this.tokenIndex];
    const ch = token.text[this.charIndex];
    this.appendChar(ch, token.cls);
    this.charIndex += 1;

    if (this.charIndex >= token.text.length) {
      this.tokenIndex += 1;
      this.charIndex = 0;
      this.currentSpan = null;
    }

    const delay = ch === "\n" ? 75 : ch === " " ? 16 : 28;
    this.timerId = window.setTimeout(() => this.tick(), delay);
  }

  completeImmediately() {
    this.stop();
    while (this.tokenIndex < CONFESSION_TOKENS.length) {
      const token = CONFESSION_TOKENS[this.tokenIndex];
      while (this.charIndex < token.text.length) {
        this.appendChar(token.text[this.charIndex], token.cls);
        this.charIndex += 1;
      }
      this.tokenIndex += 1;
      this.charIndex = 0;
      this.currentSpan = null;
    }
    this.finish();
  }

  finish() {
    if (this.isFinished) return;
    this.isFinished = true;
    this.stop();
    this.cursorEl.classList.add("is-done");
    if (typeof this.onComplete === "function") {
      this.onComplete();
    }
  }
}
