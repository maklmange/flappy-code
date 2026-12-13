const scenes = document.querySelectorAll(".game > section");
const canvas = document.querySelector("#matrix-canvas");
const ctx = canvas.getContext("2d");
const fontSize = 16;
let columns = 0;
let drops = [];
let attempts = 0;

const codeEditor = window.createPythonEditor(document.querySelector("#level2-code-input"));
window.attachPythonTools(codeEditor, "#variable-challenge-scene .tool-button");

function showScene(sceneId) {
  scenes.forEach(function (scene) { scene.hidden = scene.id !== sceneId; });
  window.refreshPythonEditors(document.querySelector("#" + sceneId));
}

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  columns = Math.floor(canvas.width / fontSize);
  drops = Array.from({ length: columns }, function () { return Math.random() * -20; });
}

function drawMatrix() {
  ctx.fillStyle = "rgba(5, 7, 10, 0.14)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = fontSize + 'px "Fira Code", Consolas, monospace';
  for (let i = 0; i < drops.length; i++) {
    ctx.fillStyle = i % 7 === 0 ? "#79c0ff" : "#2ea043";
    ctx.fillText(Math.random() > 0.5 ? "1" : "0", i * fontSize, drops[i] * fontSize);
    if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) drops[i] = 0;
    drops[i] += 0.7;
  }
  requestAnimationFrame(drawMatrix);
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);
drawMatrix();

document.querySelector("#evolve-button").addEventListener("click", function () {
  const arrival = document.querySelector("#arrival-scene");
  arrival.classList.add("evolving-burst");
  setTimeout(function () {
    arrival.classList.remove("evolving-burst");
    showScene("toolbox-scene");
  }, 900);
});

document.querySelector("#start-variable-lesson-button").addEventListener("click", function () {
  showScene("variable-lesson-scene");
});
document.querySelector("#start-variable-challenge-button").addEventListener("click", function () {
  showScene("variable-challenge-scene");
});

const runButton = document.querySelector("#run-level2-code-button");
const output = document.querySelector("#level2-output");
const solutionBox = document.querySelector("#level2-solution-box");
const answer = 'world = "The world is forming"\nprint(world)';

runButton.addEventListener("click", async function () {
  runButton.disabled = true;
  output.textContent = "يجري تشغيل مفسّر بايثون...";
  const result = await window.pythonGame.run(codeEditor.getValue(), { world: "__not_set__" });
  runButton.disabled = false;

  if (result.error) {
    attempts += 1;
    const errorText = window.showPythonError(codeEditor, result.error);
    output.textContent = errorText;
    window.showPythonMistake({
      editor: codeEditor,
      answer: answer,
      attempts: attempts,
      feedback: output,
      solutionBox: solutionBox,
      solutionCode: solutionBox.querySelector("code"),
      useSolutionButton: solutionBox.querySelector("button"),
      message: errorText
    });
    return;
  }

  const runResult = result.result;
  output.textContent = runResult.output || "لم يطبع البرنامج أي شيء.";
  const printedLines = (runResult.output || "").split(/\r?\n/).map(function (line) { return line.trim(); });
  const passed = runResult.values.world === "The world is forming" &&
    runResult.values.world !== "__not_set__" &&
    printedLines.includes("The world is forming");

  if (!passed) {
    attempts += 1;
    window.showPythonMistake({
      editor: codeEditor,
      answer: answer,
      attempts: attempts,
      feedback: output,
      solutionBox: solutionBox,
      solutionCode: solutionBox.querySelector("code"),
      useSolutionButton: solutionBox.querySelector("button"),
      message: "عرّف المتغير world ثم اطبع قيمته."
    });
    return;
  }

  window.clearPythonError(codeEditor);
  attempts = 0;
  window.saveLevelCompletion(2, ["variable"]);
  const worldBackground = document.querySelector("#world-code-background");
  worldBackground.hidden = false;
  worldBackground.classList.add("visible");
  canvas.classList.add("fade-out");
  setTimeout(function () { showScene("level2-complete-scene"); }, 1200);
});
