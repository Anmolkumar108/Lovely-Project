/**
 * Scene Controller Module
 * Manages transitions, interactive cards, and Instagram reply handoff across Scenes 01–06.
 */

import {
  animateSceneIn,
  animateSceneOut,
  CodeTypewriter,
  prefersReducedMotion,
} from "./animations.js";

const INSTAGRAM_CHAT_URL = "https://www.instagram.com/direct/t/18119268514757782/";

const INSTAGRAM_REPLIES = {
  yes: "Hey Anmol ❤️ I just went through the little world you built for me... Yes, I'd love to write our story together! ✨",
  slow: "Hey Anmol 🌷 I saw what you made for me—let's talk and take things slow!",
  time: "Hey Anmol ✨ I saw the little corner you built for me, it was really thoughtful. I just need a little time right now.",
  no: "Hey Anmol, thank you for making that thoughtful page and being so respectful. I appreciate it, though I'd prefer to stay friends.",
};

async function copyTextSafely(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export class SceneManager {
  constructor({ starfield }) {
    this.starfield = starfield;
    this.currentScene = 1;
    this.isTransitioning = false;
    this.questionTimerId = null;
    this.selectedChoice = null;

    this.scenes = new Map();
    document.querySelectorAll(".scene").forEach((el) => {
      const id = Number(el.dataset.scene);
      this.scenes.set(id, el);
    });

    // HUD elements
    this.chapterNumberEl = document.getElementById("chapter-number");
    this.chapterTitleEl = document.getElementById("chapter-title");
    this.chapterDots = Array.from(document.querySelectorAll(".chapter-dot"));

    // Scene 02 elements
    this.envelopeEl = document.getElementById("envelope");
    this.letterEl = document.getElementById("secret-letter");
    this.envelopeHintEl = document.getElementById("envelope-hint");
    this.scene2ActionsEl = document.getElementById("scene-2-actions");
    this.btnScene2Continue = document.getElementById("btn-scene-2-continue");
    this.isEnvelopeOpened = false;

    // Scene 03 interactive cards
    this.noticeCards = Array.from(document.querySelectorAll(".notice-card"));

    // Scene 04 elements
    this.scene4ActionsEl = document.getElementById("scene-4-actions");
    this.btnScene4Continue = document.getElementById("btn-scene-4-continue");
    this.btnSkipTyping = document.getElementById("btn-skip-typing");
    this.typewriter = new CodeTypewriter(
      document.getElementById("code-output"),
      document.getElementById("code-line-numbers"),
      document.getElementById("code-cursor"),
      () => this.onTypingComplete()
    );

    // Scene 05 elements
    this.questionRevealEl = document.getElementById("question-reveal");

    // Scene 06 elements
    this.endingPanels = {
      yes: document.getElementById("ending-yes"),
      slow: document.getElementById("ending-slow"),
      time: document.getElementById("ending-time"),
      no: document.getElementById("ending-no"),
    };
    this.btnSendInstagram = document.getElementById("btn-send-instagram");
    this.igCopyFeedbackEl = document.getElementById("ig-copy-feedback");
  }

  init() {
    this.bindEvents();
    this.updateHud(1);
    animateSceneIn(this.scenes.get(1));
  }

  bindEvents() {
    // Scene 01 -> 02
    document.getElementById("btn-begin")?.addEventListener("click", () => {
      this.goTo(2);
    });

    // Scene 02 Envelope Interaction (click + keyboard)
    this.envelopeEl?.addEventListener("click", () => this.openEnvelope());
    this.envelopeEl?.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        this.openEnvelope();
      }
    });

    // Scene 02 -> 03
    this.btnScene2Continue?.addEventListener("click", () => {
      this.goTo(3);
    });

    // Scene 03 Interactive Notice Cards
    this.noticeCards.forEach((card) => {
      card.addEventListener("click", () => {
        const revealed = card.classList.toggle("is-revealed");
        card.setAttribute("aria-pressed", String(revealed));
      });
    });

    // Scene 03 -> 04
    document.getElementById("btn-scene-3-continue")?.addEventListener("click", () => {
      this.goTo(4);
    });

    // Scene 04 Skip & Continue
    this.btnSkipTyping?.addEventListener("click", () => {
      this.typewriter.completeImmediately();
    });

    this.btnScene4Continue?.addEventListener("click", () => {
      this.goTo(5);
    });

    // Scene 05 Choices -> Scene 06
    document.querySelectorAll("[data-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const choice = btn.dataset.choice;
        this.showEnding(choice);
      });
    });

    // Scene 06 Instagram DM Reply
    this.btnSendInstagram?.addEventListener("click", () => this.handleInstagramReply());

    // Replay from Scene 06
    document.getElementById("btn-replay")?.addEventListener("click", () => {
      this.replay();
    });
  }

  updateHud(sceneNum) {
    const activeScene = this.scenes.get(sceneNum);
    const title = activeScene?.dataset.title || "";
    this.chapterNumberEl.textContent = String(sceneNum).padStart(2, "0");
    this.chapterTitleEl.textContent = title;

    this.chapterDots.forEach((dot) => {
      const step = Number(dot.dataset.step);
      dot.classList.toggle("is-active", step === sceneNum);
      dot.classList.toggle("is-passed", step < sceneNum);
    });
  }

  async goTo(targetScene) {
    if (this.isTransitioning || targetScene === this.currentScene) return;
    this.isTransitioning = true;

    const previousScene = this.currentScene;
    const outgoing = this.scenes.get(previousScene);
    const incoming = this.scenes.get(targetScene);

    outgoing?.classList.remove("is-active");
    await animateSceneOut(outgoing);
    this.cleanupScene(previousScene);

    this.currentScene = targetScene;
    this.updateHud(targetScene);
    this.prepareScene(targetScene);

    incoming?.classList.add("is-active");
    this.isTransitioning = false;
    await animateSceneIn(incoming);
  }

  cleanupScene(sceneNum) {
    if (sceneNum === 4) {
      this.typewriter.stop();
    }
    if (sceneNum === 5 && this.questionTimerId !== null) {
      window.clearTimeout(this.questionTimerId);
      this.questionTimerId = null;
    }
    if (sceneNum === 6) {
      Object.values(this.endingPanels).forEach((panel) => {
        panel.hidden = true;
      });
      if (this.igCopyFeedbackEl) {
        this.igCopyFeedbackEl.textContent = "";
      }
    }
  }

  prepareScene(sceneNum) {
    if (sceneNum === 2) {
      this.resetEnvelope();
    } else if (sceneNum === 3) {
      this.noticeCards.forEach((card) => {
        card.classList.remove("is-revealed");
        card.setAttribute("aria-pressed", "false");
      });
    } else if (sceneNum === 4) {
      this.scene4ActionsEl.classList.add("is-concealed");
      this.btnScene4Continue.disabled = true;
      this.btnSkipTyping.classList.remove("is-hidden");
      this.typewriter.start();
    } else if (sceneNum === 5) {
      this.prepareQuestionScene();
    }
  }

  openEnvelope() {
    if (this.isEnvelopeOpened) return;
    this.isEnvelopeOpened = true;

    this.envelopeEl.classList.add("is-open");
    this.envelopeEl.setAttribute("aria-expanded", "true");
    this.letterEl.setAttribute("aria-hidden", "false");
    this.envelopeHintEl.classList.add("is-hidden");

    const revealDelay = prefersReducedMotion() ? 50 : 650;
    window.setTimeout(() => {
      this.scene2ActionsEl.classList.remove("is-concealed");
      this.btnScene2Continue.disabled = false;
    }, revealDelay);
  }

  resetEnvelope() {
    this.isEnvelopeOpened = false;
    this.envelopeEl.classList.remove("is-open");
    this.envelopeEl.setAttribute("aria-expanded", "false");
    this.letterEl.setAttribute("aria-hidden", "true");
    this.envelopeHintEl.classList.remove("is-hidden");
    this.scene2ActionsEl.classList.add("is-concealed");
    this.btnScene2Continue.disabled = true;
  }

  onTypingComplete() {
    this.btnSkipTyping.classList.add("is-hidden");
    this.scene4ActionsEl.classList.remove("is-concealed");
    this.btnScene4Continue.disabled = false;
  }

  prepareQuestionScene() {
    this.questionRevealEl.classList.remove("is-visible");
    if (this.questionTimerId !== null) {
      window.clearTimeout(this.questionTimerId);
    }

    const delay = prefersReducedMotion() ? 50 : 1250;
    this.questionTimerId = window.setTimeout(() => {
      this.questionRevealEl.classList.add("is-visible");
      this.questionTimerId = null;
    }, delay);
  }

  async showEnding(choice) {
    if (!this.endingPanels[choice] || this.isTransitioning) return;
    this.selectedChoice = choice;

    Object.entries(this.endingPanels).forEach(([key, panel]) => {
      panel.hidden = key !== choice;
    });

    if (this.igCopyFeedbackEl) {
      this.igCopyFeedbackEl.textContent = "";
    }

    await this.goTo(6);

    if (choice === "yes") {
      this.starfield.burstCelebration();
    }
  }

  async handleInstagramReply() {
    const replyText = INSTAGRAM_REPLIES[this.selectedChoice] || INSTAGRAM_REPLIES.yes;
    const copied = await copyTextSafely(replyText);

    if (this.igCopyFeedbackEl) {
      this.igCopyFeedbackEl.textContent = copied
        ? "Reply copied! Opening our Instagram chat — just paste & send 💌"
        : "Opening our Instagram chat — feel free to send your reply there 💌";
    }

    window.open(INSTAGRAM_CHAT_URL, "_blank", "noopener,noreferrer");
  }

  async replay() {
    this.selectedChoice = null;
    await this.goTo(1);
  }
}
