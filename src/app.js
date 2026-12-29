import { judgeRarityAnswer } from "./api.js";
import { APP_KEY, DEFAULT_MODEL, getDailyPrompts, getUtcDateKey, QUESTION_BANK } from "./config.js";

const $ = (id) => document.getElementById(id);
const BEST_KEY = "oddball_daily_best_rarity";

const state = {
  apiKey: null,
  model: DEFAULT_MODEL,
  mode: "daily",
  utcDate: getUtcDateKey(),
  prompts: getDailyPrompts(),
  idx: 0,
  results: [],
  calls: 0,
  cost: 0,
  busy: false,
  best: Number(localStorage.getItem(BEST_KEY) || 0),
};

const els = {
  connect: $("polli-connect"),
  dateSub: $("date-sub"),
  modelSelect: $("model-select"),
  costText: $("cost-text"),
  alertBar: $("alert-bar"),
  alertText: $("alert-text"),
  alertClose: $("alert-close"),
  authBanner: $("auth-banner"),
  roundPill: $("round-pill"),
  totalPill: $("total-pill"),
  questionText: $("question-text"),
  answerForm: $("answer-form"),
  answerInput: $("answer-input"),
  submitBtn: $("submit-btn"),
  resultCard: $("result-card"),
  tierBadge: $("tier-badge"),
  rarityBig: $("rarity-big"),
  rarityFill: $("rarity-fill"),
  verdictLine: $("verdict-line"),
  commonEx: $("common-ex"),
  rareEx: $("rare-ex"),
  nextBtn: $("next-btn"),
  streakPill: $("streak-pill"),
  roundList: $("round-list"),
  shareBtn: $("share-btn"),
};

function escapeHtml(s) {
  return String(s || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function showAlert(msg) {
  els.alertText.textContent = msg;
  els.alertBar.hidden = false;
}
function hideAlert() {
  els.alertBar.hidden = true;
}

function recordUsage({ calls, cost }) {
  state.calls += calls;
  state.cost += cost;
  els.costText.textContent = `${state.calls} ${state.calls === 1 ? "call" : "calls"} · $${state.cost.toFixed(4)}`;
}

function renderBoard() {
  const total = state.results.reduce((s, r) => s + r.rarity, 0);
  const max = state.mode === "daily" ? state.prompts.length * 100 : state.results.length * 100;
  els.totalPill.textContent = `TOTAL ${total} / ${max || 100}`;
  els.streakPill.textContent = `BEST ${state.best}`;
  els.shareBtn.hidden = state.results.length === 0;

  if (state.results.length === 0) {
    els.roundList.innerHTML = `<div class="empty-msg">Lock in an answer to score rarity points (0–100). Wrong answers score 0.</div>`;
    return;
  }
  els.roundList.innerHTML = state.results
    .map(
      (r) => `
      <div class="round-item">
        <div><strong>${escapeHtml(r.answer)}</strong><small>${escapeHtml(r.tier)}</small></div>
        <strong style="color:${r.valid ? "#f5c04e" : "#e85c4f"};font-family:var(--font-mono);">${r.rarity}</strong>
      </div>`,
    )
    .join("");
}

function renderQuestion() {
  const q = state.prompts[state.idx % state.prompts.length];
  els.dateSub.textContent = `${state.utcDate} UTC · RAREST RIGHT ANSWER`;
  els.roundPill.textContent =
    state.mode === "daily"
      ? `DAILY Q${state.idx + 1} OF ${state.prompts.length}`
      : `PRACTICE #${state.results.length + 1}`;
  els.questionText.textContent = q;
  els.answerInput.disabled = false;
  els.submitBtn.disabled = false;
  els.resultCard.hidden = true;
  els.answerInput.value = "";
}

function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll(".mode-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === mode);
  });
  state.results = [];
  state.idx = 0;
  if (mode === "daily") {
    state.utcDate = getUtcDateKey();
    state.prompts = getDailyPrompts(state.utcDate);
  } else {
    state.prompts = [QUESTION_BANK[Math.floor(Math.random() * QUESTION_BANK.length)]];
  }
  hideAlert();
  renderBoard();
  renderQuestion();
}

function syncConnect() {
  state.apiKey = els.connect?.apiKey || null;
  els.authBanner.hidden = Boolean(state.apiKey);
}

function init() {
  if (APP_KEY && els.connect) els.connect.setAttribute("app-key", APP_KEY);

  document.querySelectorAll(".mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => setMode(btn.dataset.mode));
  });
  els.modelSelect.addEventListener("change", () => {
    state.model = els.modelSelect.value;
  });
  els.alertClose.addEventListener("click", hideAlert);

  els.answerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const ans = els.answerInput.value.trim();
    if (!ans || state.busy) return;
    if (!state.apiKey) {
      showAlert("Connect Pollinations in the top-right first so the judge can score your answer.");
      return;
    }
    hideAlert();
    state.busy = true;
    els.submitBtn.disabled = true;
    els.submitBtn.textContent = "JUDGING…";
    try {
      const prompt = state.prompts[state.idx % state.prompts.length];
      const res = await judgeRarityAnswer({
        apiKey: state.apiKey,
        model: state.model,
        prompt,
        answer: ans,
        onUsage: recordUsage,
      });
      state.results.push({ prompt, answer: ans, ...res });
      if (res.rarity > state.best) {
        state.best = res.rarity;
        localStorage.setItem(BEST_KEY, String(state.best));
      }
      els.resultCard.hidden = false;
      els.tierBadge.textContent = res.tier;
      els.tierBadge.className = `tier-badge${res.valid ? (res.rarity >= 85 ? " oddball" : "") : " miss"}`;
      els.rarityBig.textContent = String(res.rarity);
      els.rarityFill.style.width = `${res.rarity}%`;
      els.verdictLine.textContent = res.verdict;
      els.commonEx.textContent = res.commonExample;
      els.rareEx.textContent = res.rareExample;
      els.answerInput.disabled = true;
      els.nextBtn.textContent =
        state.mode === "daily" && state.idx + 1 >= state.prompts.length
          ? "PLAY PRACTICE →"
          : "NEXT QUESTION →";
      renderBoard();
    } catch (err) {
      showAlert(err.message || "Could not judge answer.");
      els.submitBtn.disabled = false;
    } finally {
      state.busy = false;
      els.submitBtn.textContent = "LOCK IN →";
    }
  });

  els.nextBtn.addEventListener("click", () => {
    if (state.mode === "daily") {
      if (state.idx + 1 >= state.prompts.length) {
        setMode("practice");
        return;
      }
      state.idx += 1;
    } else {
      state.prompts = [QUESTION_BANK[Math.floor(Math.random() * QUESTION_BANK.length)]];
      state.idx = 0;
    }
    renderQuestion();
  });

  els.shareBtn.addEventListener("click", async () => {
    const total = state.results.reduce((s, r) => s + r.rarity, 0);
    const bars = state.results
      .map((r) => (!r.valid ? "🟥" : r.rarity >= 85 ? "🟩" : r.rarity >= 60 ? "🟨" : "🟦"))
      .join("");
    const text = `ODDBALL DAILY (${state.utcDate} UTC)\n${bars}  ${total} pts\nhttps://armin-git.github.io/oddball-daily/`;
    try {
      await navigator.clipboard.writeText(text);
      els.shareBtn.textContent = "Copied!";
      setTimeout(() => {
        els.shareBtn.textContent = "Copy Share Grid";
      }, 1500);
    } catch {
      showAlert("Could not copy automatically.");
    }
  });

  if (els.connect) {
    els.connect.addEventListener("change", syncConnect);
    els.connect.addEventListener("connect", syncConnect);
    els.connect.addEventListener("disconnect", syncConnect);
    customElements.whenDefined("polli-connect").then(syncConnect);
  }

  renderBoard();
  renderQuestion();
}

init();
