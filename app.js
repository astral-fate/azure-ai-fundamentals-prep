(function () {
  const bankSelect = document.getElementById("bankSelect");
  const domainSelect = document.getElementById("domainSelect");
  const extraFilter = document.getElementById("extraFilter");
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

  function classifyDomain(text, rawTopic) {
    const t = ((text || "") + " " + (rawTopic || "")).toLowerCase();
    if (/foundry|openai|gpt|llm|rag|retrieval|embedding|token|prompt|agent|content understanding|generative|dall-e|temperature|top_p/.test(t)) {
      return "GenAI & Foundry";
    }
    if (/vision|image|object detection|segmentation|ocr|face|facial|bounding box|custom vision|video indexer/.test(t)) {
      return "Computer Vision";
    }
    if (/nlp|language|sentiment|key phrase|ner|entity|speech|translat|bot|qna|clu|luis|document intelligence|form recognizer|ai search/.test(t)) {
      return "NLP & Speech";
    }
    if (/regression|classification|clustering|confusion matrix|precision|recall|f1|rmse|mae|r2|automl|designer|compute|overfitting|feature|label|training|validation/.test(t)) {
      return "Machine Learning";
    }
    return "Responsible AI & Workloads";
  }

  function isLegacy(text) {
    return /qna maker|\bluis\b|form recognizer|cognitive search|anomaly detector/i.test(text || "");
  }

  function normalize901(item) {
    const opts = Array.isArray(item.options)
      ? item.options
      : Object.entries(item.options || {}).map(([k, v]) => `${k}. ${v}`);
    let exp = "";
    if (item.explanations && typeof item.explanations === "object") {
      exp = Object.entries(item.explanations).map(([k, v]) => `${k}: ${v}`).join(" | ");
    } else if (item.explanations) {
      exp = String(item.explanations);
    }
    const qStr = (item.scenario ? `[Scenario: ${item.scenario}] ` : "") + (item.question || "");
    const domain = classifyDomain(qStr, (item.objective || "") + " " + (item.topic || ""));
    return {
      bankTag: "AI-901 (2026)",
      domain,
      topic: `${item.objective || "AI-901"} — ${item.topic || ""}`,
      question: qStr,
      options: opts,
      answer: String(item.correct_answer || ""),
      explanation: exp,
      legacy: false
    };
  }

  function normalize900(item) {
    const qStr = item.question || "";
    const domain = classifyDomain(qStr, item.topic || "");
    return {
      bankTag: "AI-900",
      domain,
      topic: item.topic || item.source || "General",
      question: qStr,
      options: item.options || [],
      answer: String(item.answer || ""),
      explanation: item.explanation || "",
      legacy: isLegacy(qStr + " " + (item.answer || ""))
    };
  }

  function loadBank() {
    const mode = bankSelect.value;
    const q901 = (window.AI901_QUESTIONS || []).map(normalize901);
    const q900 = (window.AI900_QUESTIONS || []).map(normalize900);

    if (mode === "ai901") {
      rawList = q901;
    } else if (mode === "combined2026") {
      rawList = [...q901, ...q900.filter((q) => !q.legacy)];
    } else {
      rawList = q900;
    }
    applyFilters();
  }

  function applyFilters() {
    const dom = domainSelect.value;
    const ext = extraFilter.value;
    const kw = searchInput.value.trim().toLowerCase();

    filtered = rawList.filter((q) => {
      if (dom !== "ALL" && q.domain !== dom) return false;
      if (ext === "EXPLAINED" && !q.explanation) return false;
      if (ext === "NO_LEGACY" && q.legacy) return false;
      if (kw && !q.question.toLowerCase().includes(kw) && !q.answer.toLowerCase().includes(kw) && !q.topic.toLowerCase().includes(kw)) {
        return false;
      }
      return true;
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
    const pool = [...filtered].sort(() => Math.random() - 0.5).slice(0, 45);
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
    qMeta.textContent = `[${q.bankTag}] • ${q.domain} • ${q.topic}`;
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
  domainSelect.onchange = applyFilters;
  extraFilter.onchange = applyFilters;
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
