(function () {
  const bankSelect = document.getElementById("bankSelect");
  const topicSelect = document.getElementById("topicSelect");
  const searchInput = document.getElementById("searchInput");
  const examModeBtn = document.getElementById("examModeBtn");
  const shuffleBtn = document.getElementById("shuffleBtn");

  const progressText = document.getElementById("progressText");
  const scoreText = document.getElementById("scoreText");
  const timerText = document.getElementById("timerText");
  const qMeta = document.getElementById("qMeta");
  const qText = document.getElementById("qText");
  const optionsBox = document.getElementById("optionsBox");
  const expBox = document.getElementById("expBox");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const revealBtn = document.getElementById("revealBtn");

  let rawList = [];
  let filtered = [];
  let idx = 0;
  let answered = 0;
  let correctCount = 0;
  let timerId = null;

  function normalizeItem(item, bank) {
    if (bank === "ai901") {
      const opts = Array.isArray(item.options)
        ? item.options
        : Object.entries(item.options || {}).map(([k, v]) => `${k}. ${v}`);
      let exp = "";
      if (item.explanations && typeof item.explanations === "object") {
        exp = Object.entries(item.explanations).map(([k, v]) => `${k}: ${v}`).join(" | ");
      } else if (item.explanations) {
        exp = String(item.explanations);
      }
      return {
        topic: `${item.objective || "AI-901"} — ${item.topic || ""}`,
        question: (item.scenario ? `[Scenario: ${item.scenario}] ` : "") + (item.question || ""),
        options: opts,
        answer: String(item.correct_answer || ""),
        explanation: exp
      };
    }
    return {
      topic: item.topic || item.source || "General",
      question: item.question || "",
      options: item.options || [],
      answer: String(item.answer || ""),
      explanation: item.explanation || ""
    };
  }

  function loadBank() {
    const bank = bankSelect.value;
    const src = bank === "ai901" ? (window.AI901_QUESTIONS || []) : (window.AI900_QUESTIONS || []);
    rawList = src.map((x) => normalizeItem(x, bank));

    const topics = Array.from(new Set(rawList.map((q) => q.topic))).sort();
    topicSelect.innerHTML = '<option value="ALL">All Topics / Sources (' + rawList.length + ')</option>';
    topics.forEach((t) => {
      const opt = document.createElement("option");
      opt.value = t;
      opt.textContent = t;
      topicSelect.appendChild(opt);
    });
    applyFilters();
  }

  function applyFilters() {
    const t = topicSelect.value;
    const kw = searchInput.value.trim().toLowerCase();
    filtered = rawList.filter((q) => {
      const okTopic = t === "ALL" || q.topic === t;
      const okKw = !kw || q.question.toLowerCase().includes(kw) || q.answer.toLowerCase().includes(kw);
      return okTopic && okKw;
    });
    idx = 0;
    answered = 0;
    correctCount = 0;
    stopTimer();
    render();
  }

  function stopTimer() {
    if (timerId) clearInterval(timerId);
    timerId = null;
    timerText.textContent = "";
  }

  function startExam() {
    const pool = [...rawList].sort(() => Math.random() - 0.5).slice(0, 45);
    filtered = pool;
    idx = 0;
    answered = 0;
    correctCount = 0;
    stopTimer();
    let secs = 45 * 60;
    timerId = setInterval(() => {
      secs--;
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      timerText.textContent = `Time Left: ${m}:${s < 10 ? "0" : ""}${s}`;
      if (secs <= 0) stopTimer();
    }, 1000);
    render();
  }

  function isMatch(optText, answerText) {
    const o = optText.trim().toLowerCase();
    const a = answerText.trim().toLowerCase();
    if (!a) return false;
    if (o === a || a.includes(o) || o.includes(a)) return true;
    const letterMatch = a.match(/^([a-f])$/i);
    if (letterMatch && o.startsWith(letterMatch[1].toLowerCase() + ".")) return true;
    return false;
  }

  function render() {
    const pct = answered ? Math.round((correctCount / answered) * 100) : 0;
    scoreText.textContent = `Score: ${correctCount} / ${answered} (${pct}%)`;
    if (!filtered.length) {
      progressText.textContent = "0 questions";
      qMeta.textContent = "";
      qText.textContent = "No questions match your filter.";
      optionsBox.innerHTML = "";
      expBox.style.display = "none";
      return;
    }
    const q = filtered[idx];
    progressText.textContent = `Question ${idx + 1} of ${filtered.length}`;
    qMeta.textContent = q.topic;
    qText.textContent = q.question;
    optionsBox.innerHTML = "";
    expBox.style.display = "none";
    expBox.innerHTML = "";

    if (q.options && q.options.length) {
      q.options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.className = "opt-btn";
        btn.textContent = opt;
        btn.onclick = () => {
          const allBtns = optionsBox.querySelectorAll(".opt-btn");
          allBtns.forEach((b) => (b.disabled = true));
          const right = isMatch(opt, q.answer);
          answered++;
          if (right) {
            correctCount++;
            btn.classList.add("correct");
          } else {
            btn.classList.add("wrong");
            allBtns.forEach((b) => {
              if (isMatch(b.textContent, q.answer)) b.classList.add("correct");
            });
          }
          showAnswer(q);
          const p2 = answered ? Math.round((correctCount / answered) * 100) : 0;
          scoreText.textContent = `Score: ${correctCount} / ${answered} (${p2}%)`;
        };
        optionsBox.appendChild(btn);
      });
    }
  }

  function showAnswer(q) {
    expBox.style.display = "block";
    expBox.innerHTML = `<strong>Answer:</strong> ${q.answer}` + (q.explanation ? `<br><br><strong>Explanation:</strong> ${q.explanation}` : "");
  }

  bankSelect.onchange = loadBank;
  topicSelect.onchange = applyFilters;
  searchInput.oninput = applyFilters;
  shuffleBtn.onclick = () => {
    filtered.sort(() => Math.random() - 0.5);
    idx = 0;
    render();
  };
  examModeBtn.onclick = startExam;
  prevBtn.onclick = () => { if (idx > 0) { idx--; render(); } };
  nextBtn.onclick = () => { if (idx < filtered.length - 1) { idx++; render(); } };
  revealBtn.onclick = () => { if (filtered[idx]) showAnswer(filtered[idx]); };

  loadBank();
})();
