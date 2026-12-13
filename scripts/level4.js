const scenes = document.querySelectorAll(".game > section");
let attempts = 0;

const editor = window.createPythonEditor(document.querySelector("#level4-code-input"));
window.attachPythonTools(editor, "#bridge-challenge-scene .tool-button");

function showScene(sceneId) {
  scenes.forEach(function (scene) { scene.hidden = scene.id !== sceneId; });
  window.refreshPythonEditors(document.querySelector("#" + sceneId));
}

document.querySelector("#learn-branches-button").addEventListener("click", function () {
  showScene("branches-lesson-scene");
});

document.querySelector("#unlock-branches-button").addEventListener("click", function () {
  window.saveUnlockedTools(["elif", "else"]);
  showScene("bridge-challenge-scene");
  editor.focus();
});

const feedback = document.querySelector("#level4-feedback");
const solutionBox = document.querySelector("#level4-solution-box");
const answer = "if energy >= 3:\n    jump()\nelif energy >= 1:\n    cross_carefully()\nelse:\n    recharge()";
const energyCases = [
  { energy: 3, action: "jump" },
  { energy: 1, action: "cross_carefully" },
  { energy: 0, action: "recharge" }
];

async function checkPlan() {
  for (const testCase of energyCases) {
    const result = await window.pythonGame.run(editor.getValue(), { energy: testCase.energy });
    if (result.error) return { error: result.error };
    const actions = result.result.actions;
    if (actions.length !== 1 || actions[0] !== testCase.action) {
      return { passed: false };
    }
  }
  return { passed: true };
}

async function animateBridge() {
  const bridgeParts = document.querySelectorAll(".bridge-part");
  const messages = [
    "الطاقة 3: بايت يقفز فوق الفجوة!",
    "الطاقة 1: بايت يعبر بحذر.",
    "الطاقة 0: بايت يعيد شحن طاقته."
  ];

  for (let i = 0; i < bridgeParts.length; i++) {
    bridgeParts[i].classList.add("is-active");
    feedback.textContent = messages[i];
    await new Promise(function (resolve) { setTimeout(resolve, 700); });
    bridgeParts[i].classList.remove("is-active");
    bridgeParts[i].classList.add("is-crossed");
  }

  window.saveLevelCompletion(4, ["elif", "else"]);
  showScene("level4-complete-scene");
}

document.querySelector("#run-level4-code-button").addEventListener("click", async function () {
  const button = document.querySelector("#run-level4-code-button");
  button.disabled = true;
  feedback.textContent = "يجري اختبار خطتك مع قيم الطاقة 3 و1 و0...";
  const result = await checkPlan();
  button.disabled = false;

  if (result.error) {
    attempts += 1;
    const errorText = window.showPythonError(editor, result.error);
    window.showPythonMistake({
      editor: editor, answer: answer, attempts: attempts, feedback: feedback,
      solutionBox: solutionBox, solutionCode: solutionBox.querySelector("code"),
      useSolutionButton: solutionBox.querySelector("button"), message: errorText
    });
    return;
  }
  if (!result.passed) {
    attempts += 1;
    window.showPythonMistake({
      editor: editor, answer: answer, attempts: attempts, feedback: feedback,
      solutionBox: solutionBox, solutionCode: solutionBox.querySelector("code"),
      useSolutionButton: solutionBox.querySelector("button"),
      message: "اختبر الحالات الثلاث: اقفز عند 3، اعبر بحذر عند 1، واشحن عند 0."
    });
    return;
  }

  attempts = 0;
  window.clearPythonError(editor);
  await animateBridge();
});
