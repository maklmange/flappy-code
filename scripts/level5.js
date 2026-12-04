const scenes = document.querySelectorAll(".game > section");

function showScene(sceneId) {
  scenes.forEach(function (scene) {
    scene.hidden = scene.id !== sceneId;
  });
}

const rounds = [
  {
    prompt: "الجولة 1: استخدم print() لتمرير attack() وإرسال رسالة تشوش البرنامج.",
    hint: "اضغط print() ثم أضف attack() داخل القوسين ليصبح: print(attack())",
    answer: "print(attack())"
  },
  {
    prompt: 'الجولة 2: أنشئ متغيراً باسم signal وقيمته "Byte is strong" ثم اطبعه.',
    hint: 'اضغط "متغير" ثم انزل سطراً واضغط print() واكتب signal داخل القوسين.',
    answer: 'signal = "Byte is strong"\nprint(signal)'
  },
  {
    prompt: 'الجولة 3: اكتب شرط if يتحقق أن boss_state يساوي "exposed" ثم نفّذ attack().',
    hint: "اضغط if ثم اضغط attack() ليُدرج داخل الشرط بمسافة بادئة.",
    answer: 'if boss_state == "exposed":\n    attack()'
  },
  {
    prompt: 'الجولة 4: إذا كان boss_state يساوي "charging" نفّذ defend()، وإلا نفّذ attack().',
    hint: "اكتب الشرط الأول مع defend()، ثم اضغط else وأضف attack() داخلها.",
    answer:
      'if boss_state == "charging":\n    defend()\nelse:\n    attack()'
  },
  {
    prompt: 'الجولة 5: عرّف message = "Byte is safe"، اطبعها، ثم اختر attack() أو defend() أو recharge() حسب boss_state.',
    hint: 'متغير + print(message) ثم if / elif / else مع attack() و defend() و recharge().',
    answer:
      'message = "Byte is safe"\n' +
      "print(message)\n" +
      'if boss_state == "exposed":\n' +
      "    attack()\n" +
      'elif boss_state == "charging":\n' +
      "    defend()\n" +
      "else:\n" +
      "    recharge()"
  }
];

let currentRound = 0;
let remainingHealth = rounds.length;
let failedAttempts = 0;

const codeInput = document.querySelector("#boss-code-input");
const feedback = document.querySelector("#boss-feedback");
const solutionBox = document.querySelector("#solution-box");
const solutionCode = solutionBox.querySelector("code");
const runButton = document.querySelector("#run-boss-code-button");
const retryButton = document.querySelector("#retry-level5-button");
const bossVisual = document.querySelector("#boss-visual");
const healthFill = document.querySelector("#boss-health-fill");
const healthLabel = document.querySelector("#boss-health-label");
const healthBar = document.querySelector(".boss-health-bar");
const roundNumber = document.querySelector("#round-number");
const roundPrompt = document.querySelector("#round-prompt");
const roundHint = document.querySelector("#round-hint");
const roundDots = document.querySelectorAll(".round-dot");

document
  .querySelector("#start-boss-fight-button")
  .addEventListener("click", function () {
    resetLevelState();
    showScene("boss-fight-scene");
    updateRoundDisplay();
  });

retryButton.addEventListener("click", function () {
  resetLevelState();
  showScene("boss-fight-scene");
  updateRoundDisplay();
});

function resetLevelState() {
  currentRound = 0;
  remainingHealth = rounds.length;
  failedAttempts = 0;

  const oldBackground = document.querySelector("#world-code-background");
  const victoryBackground = document.querySelector("#victory-code-background");

  oldBackground.style.opacity = "1";
  victoryBackground.hidden = true;

  healthFill.style.width = "100%";
  healthLabel.textContent =
    "قوة العدو: " + remainingHealth + " / " + rounds.length;
  healthBar.setAttribute("aria-valuenow", remainingHealth);
  runButton.disabled = false;
}

function updateRoundDisplay() {
  failedAttempts = 0;
  roundNumber.textContent =
    "الجولة " + (currentRound + 1) + " من " + rounds.length;

  roundPrompt.textContent = rounds[currentRound].prompt;
  roundHint.textContent = "تلميح: " + rounds[currentRound].hint;
  codeInput.value = "";
  feedback.textContent = "";
  solutionBox.hidden = true;
  solutionCode.textContent = "";

  roundDots.forEach(function (dot, index) {
    dot.classList.toggle("done", index < currentRound);
    dot.classList.toggle("active", index === currentRound);
  });

  codeInput.focus();
}

function codeMatches(actualCode, expectedCode) {
  const actualLines = actualCode
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter(function (line) {
      return line.trim() !== "";
    });

  const expectedLines = expectedCode.split("\n");

  if (actualLines.length !== expectedLines.length) {
    return false;
  }

  return actualLines.every(function (line, index) {
    const expectedLine = expectedLines[index];

    if (line.trim() !== expectedLine.trim()) {
      return false;
    }

    if (expectedLine.startsWith("    ")) {
      return /^\s+/.test(line);
    }

    return true;
  });
}

const snippets = {
  print: "print()",
  variable: 'signal = "Byte is strong"',
  if: 'if boss_state == "exposed":\n    ',
  elif: '\nelif boss_state == "charging":\n    ',
  else: "\nelse:\n    ",
  attack: "attack()",
  defend: "defend()",
  recharge: "recharge()"
};

document.querySelectorAll(".tool-button").forEach(function (button) {
  button.addEventListener("click", function () {
    const tool = button.dataset.tool;
    let snippet = snippets[tool];

    if (!snippet) {
      return;
    }

    if (tool === "variable" && currentRound === 4) {
      snippet = 'message = "Byte is safe"';
    }

    const start = codeInput.selectionStart;
    const end = codeInput.selectionEnd;
    const value = codeInput.value;

    const textBeforeCursor = value.slice(0, start);
    const currentLineBeforeCursor = textBeforeCursor.split("\n").pop();
    const isActionTool =
      tool === "attack" || tool === "defend" || tool === "recharge";

    if (
      isActionTool &&
      /:\s*$/.test(currentLineBeforeCursor) &&
      !currentLineBeforeCursor.endsWith("    ")
    ) {
      snippet = "    " + snippet;
    }

    codeInput.setRangeText(snippet, start, end, "end");
    codeInput.focus();

    if (tool === "print") {
      const cursorPosition = start + "print(".length;
      codeInput.setSelectionRange(cursorPosition, cursorPosition);
    }
  });
});

function hitBoss() {
  remainingHealth -= 1;

  healthFill.style.width =
    (remainingHealth / rounds.length) * 100 + "%";
  healthLabel.textContent =
    "قوة العدو: " + remainingHealth + " / " + rounds.length;
  healthBar.setAttribute("aria-valuenow", remainingHealth);

  bossVisual.classList.remove("hit");
  void bossVisual.offsetWidth;
  bossVisual.classList.add("hit");

  setTimeout(function () {
    bossVisual.classList.remove("hit");
  }, 500);
}

function saveVictory() {
  const progress = JSON.parse(
    localStorage.getItem("flappyCodeProgress") || "{}"
  );

  progress.level5Complete = true;
  progress.bossDefeated = true;
  progress.unlockedLevel = Math.max(
    Number(progress.unlockedLevel) || 1,
    6
  );

  localStorage.setItem("flappyCodeProgress", JSON.stringify(progress));
}

function showVictory() {
  saveVictory();

  const oldBackground = document.querySelector("#world-code-background");
  const victoryBackground = document.querySelector(
    "#victory-code-background"
  );

  oldBackground.style.opacity = "0";
  victoryBackground.hidden = false;

  setTimeout(function () {
    showScene("boss-victory-scene");
  }, 1200);
}

runButton.addEventListener("click", function () {
  const expectedCode = rounds[currentRound].answer;

  if (!codeMatches(codeInput.value, expectedCode)) {
    failedAttempts += 1;

    if (failedAttempts === 2) {
      feedback.textContent =
        "محاولة غير موفقة للمرة الثانية (متبقية محاولة واحدة). هذا هو الكود الصحيح للجولة:";
      solutionCode.textContent = expectedCode;
      solutionBox.hidden = false;
      return;
    }

    if (failedAttempts >= 3) {
      runButton.disabled = true;
      feedback.textContent =
        "انتهت المحاولات الثلاث في هذه الجولة! سيتم الانتقال إلى شاشة الخسارة.";
      setTimeout(function () {
        runButton.disabled = false;
        showScene("boss-defeat-scene");
      }, 900);
      return;
    }

    feedback.textContent =
      "الكود غير مطابق للمطلوب (المحاولة 1 من 3). راجع المطلوب أو التلميح وحاول مرة أخرى.";
    return;
  }

  runButton.disabled = true;
  feedback.textContent = "أصبت العدو! تم تسجيل الهجمة بنجاح.";
  solutionBox.hidden = true;
  hitBoss();

  setTimeout(function () {
    currentRound += 1;
    runButton.disabled = false;

    if (currentRound === rounds.length) {
      showVictory();
    } else {
      updateRoundDisplay();
    }
  }, 650);
});