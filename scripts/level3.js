const scenes = document.querySelectorAll(".game > section");
const canvas = document.querySelector("#matrix-canvas");
const context = canvas.getContext("2d");
const fontSize = 16;
let columns = 0;
let drops = [];
let attempts = 0;

const codeEditor = window.createPythonEditor(document.querySelector("#level3-code-input"));
window.attachPythonTools(codeEditor, "#gate-challenge-scene .tool-button");

function showScene(sceneId) {
  scenes.forEach(function (scene) { scene.hidden = scene.id !== sceneId; });
  window.refreshPythonEditors(document.querySelector("#" + sceneId));
}

function resizeMatrix() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  columns = Math.floor(canvas.width / fontSize);
  drops = Array.from({ length: columns }, function () { return Math.random() * -20; });
}

function drawMatrix() {
  context.fillStyle = "rgba(5, 7, 10, 0.14)";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.font = fontSize + 'px "Fira Code", Consolas, monospace';
  for (let i = 0; i < drops.length; i++) {
    context.fillStyle = i % 7 === 0 ? "#79c0ff" : "#2ea043";
    context.fillText(Math.random() > 0.5 ? "1" : "0", i * fontSize, drops[i] * fontSize);
    if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0;
    drops[i] += 0.7;
  }
  requestAnimationFrame(drawMatrix);
}

resizeMatrix();
window.addEventListener("resize", resizeMatrix);
drawMatrix();

document.querySelector("#learn-if-button").addEventListener("click", function () {
  showScene("if-lesson-scene");
});

document.querySelector("#unlock-if-button").addEventListener("click", function () {
  window.saveUnlockedTools(["if"]);
  showScene("gate-challenge-scene");
  codeEditor.focus();
});

const feedback = document.querySelector("#level3-feedback");
const solutionBox = document.querySelector("#level3-solution-box");
const answer = "if power >= 3:\n    open_gate()";
document.querySelector("#run-level3-code-button").addEventListener("click", async function () {
  const button = document.querySelector("#run-level3-code-button");
  button.disabled = true;
  feedback.textContent = "يجري تشغيل الكود على طاقتين مختلفتين...";
  const highPower = await window.pythonGame.run(codeEditor.getValue(), { power: 3 });
  if (highPower.error) {
    button.disabled = false;
    attempts += 1;
    const errorText = window.showPythonError(codeEditor, highPower.error);
    window.showPythonMistake({
      editor: codeEditor, answer: answer, attempts: attempts, feedback: feedback,
      solutionBox: solutionBox, solutionCode: solutionBox.querySelector("code"),
      useSolutionButton: solutionBox.querySelector("button"), message: errorText
    });
    return;
  }

  const lowPower = await window.pythonGame.run(codeEditor.getValue(), { power: 2 });
  button.disabled = false;
  if (lowPower.error) {
    attempts += 1;
    const errorText = window.showPythonError(codeEditor, lowPower.error);
    window.showPythonMistake({
      editor: codeEditor, answer: answer, attempts: attempts, feedback: feedback,
      solutionBox: solutionBox, solutionCode: solutionBox.querySelector("code"),
      useSolutionButton: solutionBox.querySelector("button"), message: errorText
    });
    return;
  }

  const openedAtHighPower = highPower.result.actions.includes("open_gate");
  const stayedClosedAtLowPower = !lowPower.result.actions.includes("open_gate");
  if (!openedAtHighPower || !stayedClosedAtLowPower) {
    attempts += 1;
    window.showPythonMistake({
      editor: codeEditor, answer: answer, attempts: attempts, feedback: feedback,
      solutionBox: solutionBox, solutionCode: solutionBox.querySelector("code"),
      useSolutionButton: solutionBox.querySelector("button"),
      message: "يجب أن تُفتح البوابة عند power = 3 وأن تبقى مغلقة عند power = 2."
    });
    return;
  }

  window.clearPythonError(codeEditor);
  attempts = 0;
  const gate = document.querySelector("#gate");
  const gateStatus = document.querySelector("#gate-status");
  const livingBackground = document.querySelector("#living-code-background");
  gateStatus.textContent = "[ OPEN ]";
  gate.classList.add("gate--open");
  canvas.classList.add("fade-out");
  livingBackground.hidden = false;
  window.saveLevelCompletion(3, ["if"]);

  setTimeout(function () {
    gate.hidden = true;
    showScene("world-reveal-scene");
  }, 1200);
});
