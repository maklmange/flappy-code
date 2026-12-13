const scenes = document.querySelectorAll(".game > section");

function showScene(sceneId) {
  scenes.forEach(function (scene) { scene.hidden = scene.id !== sceneId; });
  window.refreshPythonEditors(document.querySelector("#" + sceneId));
}

const rounds = [
  {
    prompt: "الجولة 1: نفّذ attack() واطبع نتيجته لتشتيت البرنامج الخبيث.",
    hint: "ضع attack() داخل print().",
    answer: "print(attack())",
    cases: [{ variables: {}, check: function (result) {
      return result.actions.length === 1 && result.actions[0] === "attack" &&
        (result.output || "").trim().includes("attack");
    }}]
  },
  {
    prompt: 'الجولة 2: احفظ "Byte is strong" في signal ثم اطبع المتغير.',
    hint: "أنشئ signal ثم استخدم print(signal).",
    answer: 'signal = "Byte is strong"\nprint(signal)',
    cases: [{ variables: {}, check: function (result) {
      return result.values.signal === "Byte is strong" &&
        (result.output || "").split(/\r?\n/).map(function (line) { return line.trim(); }).includes("Byte is strong");
    }}]
  },
  {
    prompt: 'الجولة 3: استخدم if لمهاجمة العدو عندما تكون حالته "exposed".',
    hint: "استدعِ attack() داخل شرط يفحص boss_state.",
    answer: 'if boss_state == "exposed":\n    attack()',
    cases: [
      { variables: { boss_state: "exposed" }, action: "attack" },
      { variables: { boss_state: "charging" }, action: null }
    ]
  },
  {
    prompt: 'الجولة 4: دافع عندما تكون حالة العدو "charging"، وإلا هاجم.',
    hint: "استخدم if وelse واختر defend() أو attack().",
    answer: 'if boss_state == "charging":\n    defend()\nelse:\n    attack()',
    cases: [
      { variables: { boss_state: "charging" }, action: "defend" },
      { variables: { boss_state: "exposed" }, action: "attack" }
    ]
  },
  {
    prompt: 'الجولة 5: اطبع message = "Byte is safe"، ثم اختر الهجوم أو الدفاع أو إعادة الشحن حسب حالة العدو.',
    hint: "استخدم متغيرًا وprint ثم if وelif وelse.",
    answer: 'message = "Byte is safe"\nprint(message)\nif boss_state == "exposed":\n    attack()\nelif boss_state == "charging":\n    defend()\nelse:\n    recharge()',
    cases: [
      { variables: { boss_state: "exposed" }, action: "attack" },
      { variables: { boss_state: "charging" }, action: "defend" },
      { variables: { boss_state: "safe" }, action: "recharge" }
    ],
    checkMessage: true
  }
];

const toolTemplates = [
  {
    variable: "boss_state", variableLabel: "boss_state",
    if: 'if boss_state == "exposed":\n    ',
    elif: '\nelif boss_state == "charging":\n    ',
    else: "\nelse:\n    ",
    enabled: ["print", "attack"]
  },
  {
    variable: 'signal = "Byte is strong"', variableLabel: "أضف signal",
    if: 'if boss_state == "exposed":\n    ',
    elif: '\nelif boss_state == "charging":\n    ',
    else: "\nelse:\n    ",
    enabled: ["print", "variable"]
  },
  {
    variable: "boss_state", variableLabel: "boss_state",
    if: 'if boss_state == "exposed":\n    ',
    elif: '\nelif boss_state == "charging":\n    ',
    else: "\nelse:\n    ",
    enabled: ["if", "attack"]
  },
  {
    variable: "boss_state", variableLabel: "boss_state",
    if: 'if boss_state == "charging":\n    ',
    elif: '\nelif boss_state == "exposed":\n    ',
    else: "\nelse:\n    ",
    enabled: ["if", "else", "attack", "defend"]
  },
  {
    variable: 'message = "Byte is safe"', variableLabel: "أضف message",
    if: 'if boss_state == "exposed":\n    ',
    elif: '\nelif boss_state == "charging":\n    ',
    else: "\nelse:\n    ",
    enabled: ["print", "variable", "if", "elif", "else", "attack", "defend", "recharge"]
  }
];

let currentRound = 0;
let remainingHealth = rounds.length;
let attempts = 0;

const editor = window.createPythonEditor(document.querySelector("#boss-code-input"));
window.attachPythonTools(editor, "#boss-fight-scene .tool-button");

const feedback = document.querySelector("#boss-feedback");
const solutionBox = document.querySelector("#solution-box");
const solutionCode = solutionBox.querySelector("code");
const useSolutionButton = document.querySelector("#use-boss-solution");
const runButton = document.querySelector("#run-boss-code-button");
const bossVisual = document.querySelector("#boss-visual");
const healthFill = document.querySelector("#boss-health-fill");
const healthLabel = document.querySelector("#boss-health-label");
const healthBar = document.querySelector(".boss-health-bar");
const roundNumber = document.querySelector("#round-number");
const roundPrompt = document.querySelector("#round-prompt");
const roundHint = document.querySelector("#round-hint");
const roundDots = document.querySelectorAll(".round-dot");
const defeatMessage = document.querySelector("#defeat-message");
const defeatRound = document.querySelector("#defeat-round");
const defeatSolutionCode = document.querySelector("#defeat-solution-code");

document.querySelector("#start-boss-fight-button").addEventListener("click", function () {
  resetFight();
  showScene("boss-fight-scene");
  updateRoundDisplay();
});

document.querySelector("#retry-level5-button").addEventListener("click", function () {
  resetFight();
  showScene("boss-fight-scene");
  updateRoundDisplay();
});

function resetFight() {
  currentRound = 0;
  remainingHealth = rounds.length;
  attempts = 0;
  document.querySelector("#world-code-background").style.opacity = "1";
  document.querySelector("#victory-code-background").hidden = true;
  healthFill.style.width = "100%";
  healthLabel.textContent = "قوة العدو: " + remainingHealth + " / " + rounds.length;
  healthBar.setAttribute("aria-valuenow", remainingHealth);
  runButton.disabled = false;
  defeatSolutionCode.textContent = "";
}

function updateToolbox() {
  const templates = toolTemplates[currentRound];
  const buttons = {
    variable: document.querySelector("#boss-variable-tool"),
    if: document.querySelector("#boss-if-tool"),
    elif: document.querySelector("#boss-elif-tool"),
    else: document.querySelector("#boss-else-tool")
  };

  buttons.variable.dataset.code = templates.variable;
  buttons.variable.textContent = templates.variableLabel;
  buttons.if.dataset.code = templates.if;
  buttons.elif.dataset.code = templates.elif;
  buttons.else.dataset.code = templates.else;

  document.querySelectorAll("#boss-fight-scene .tool-button").forEach(function (button) {
    const isAvailable = templates.enabled.includes(button.dataset.tool);
    button.disabled = !isAvailable;
    button.title = isAvailable ? "" : "هذه الأداة غير مطلوبة في هذه الجولة.";
  });
}

function updateRoundDisplay() {
  attempts = 0;
  roundNumber.textContent = "الجولة " + (currentRound + 1) + " من " + rounds.length;
  roundPrompt.textContent = rounds[currentRound].prompt;
  roundHint.textContent = "تلميح: " + rounds[currentRound].hint;
  editor.setValue("");
  feedback.textContent = "";
  solutionBox.hidden = true;
  useSolutionButton.hidden = true;
  solutionCode.textContent = "";
  updateToolbox();
  roundDots.forEach(function (dot, index) {
    dot.classList.toggle("done", index < currentRound);
    dot.classList.toggle("active", index === currentRound);
  });
  editor.focus();
}

async function checkRound(round) {
  for (const testCase of round.cases) {
    const result = await window.pythonGame.run(editor.getValue(), testCase.variables);
    if (result.error) return { error: result.error };
    if (testCase.check && !testCase.check(result.result)) return { passed: false };
    if (testCase.action !== undefined) {
      const actions = result.result.actions;
      const expected = testCase.action;
      if (expected === null ? actions.length !== 0 : (actions.length !== 1 || actions[0] !== expected)) {
        return { passed: false };
      }
    }
    if (round.checkMessage &&
        (result.result.values.message !== "Byte is safe" ||
         !(result.result.output || "").split(/\r?\n/).map(function (line) { return line.trim(); }).includes("Byte is safe"))) {
      return { passed: false };
    }
  }
  return { passed: true };
}

function hitBoss() {
  remainingHealth -= 1;
  healthFill.style.width = (remainingHealth / rounds.length) * 100 + "%";
  healthLabel.textContent = "قوة العدو: " + remainingHealth + " / " + rounds.length;
  healthBar.setAttribute("aria-valuenow", remainingHealth);
  bossVisual.classList.remove("hit");
  void bossVisual.offsetWidth;
  bossVisual.classList.add("hit");
  setTimeout(function () { bossVisual.classList.remove("hit"); }, 500);
}

function showVictory() {
  window.saveLevelCompletion(5, []);
  document.querySelector("#world-code-background").style.opacity = "0";
  document.querySelector("#victory-code-background").hidden = false;
  setTimeout(function () { showScene("boss-victory-scene"); }, 1200);
}

function handleFailedAttempt(message) {
  attempts += 1;
  if (attempts >= 4) {
    defeatMessage.textContent = "بايت: أخفقنا في المحاولة الرابعة، وتمكّن البرنامج الخبيث من إيقافي.";
    defeatRound.textContent = "الخسارة في الجولة " + (currentRound + 1) + " من قتال الزعيم.";
    defeatSolutionCode.textContent = rounds[currentRound].answer;
    showScene("boss-defeat-scene");
    return;
  }

  window.showPythonMistake({
    editor: editor,
    answer: rounds[currentRound].answer,
    attempts: attempts,
    limit: 3,
    feedback: feedback,
    solutionBox: solutionBox,
    solutionCode: solutionCode,
    useSolutionButton: useSolutionButton,
    message: message
  });
}

runButton.addEventListener("click", async function () {
  runButton.disabled = true;
  feedback.textContent = "يجري تشغيل الكود واختبار أثره...";
  const result = await checkRound(rounds[currentRound]);
  runButton.disabled = false;

  if (result.error) {
    handleFailedAttempt(window.showPythonError(editor, result.error));
    return;
  }
  if (!result.passed) {
    handleFailedAttempt("لم يحدث الأثر المطلوب في هذه الجولة. راجع التلميح وحاول مرة أخرى.");
    return;
  }

  window.clearPythonError(editor);
  attempts = 0;
  feedback.textContent = "أصبت العدو! تم تسجيل الهجمة بنجاح.";
  hitBoss();
  setTimeout(function () {
    currentRound += 1;
    if (currentRound === rounds.length) {
      showVictory();
    } else {
      updateRoundDisplay();
    }
  }, 650);
});

