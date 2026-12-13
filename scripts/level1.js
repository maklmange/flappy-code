const scenes = document.querySelectorAll(".game > section");
let matrixStarted = false;
let firstAttempts = 0;
let repeatAttempts = 0;

const firstEditor = window.createPythonEditor(document.querySelector("#first-code-input"));
const repeatEditor = window.createPythonEditor(document.querySelector("#repeat-code-input"));

function showScene(sceneId) {
  scenes.forEach(function (scene) {
    scene.hidden = scene.id !== sceneId;
  });
  window.refreshPythonEditors(document.querySelector("#" + sceneId));
}

function startMatrixRain() {
  const canvas = document.getElementById("matrix-canvas");
  if (!canvas || matrixStarted) return;
  matrixStarted = true;
  canvas.hidden = false;
  requestAnimationFrame(function () { canvas.classList.add("active"); });

  const ctx = canvas.getContext("2d");
  const fontSize = 16;
  let columns = 0;
  let drops = [];

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    columns = Math.floor(canvas.width / fontSize);
    drops = Array.from({ length: columns }, function () { return Math.random() * -20; });
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function draw() {
    ctx.fillStyle = "rgba(5, 7, 10, 0.14)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = fontSize + 'px "Fira Code", Consolas, monospace';

    for (let i = 0; i < drops.length; i++) {
      const char = Math.random() > 0.5 ? "1" : "0";
      const x = i * fontSize;
      const y = drops[i] * fontSize;
      ctx.fillStyle = i % 7 === 0 ? "#79c0ff" : "#2ea043";
      ctx.fillText(char, x, y);
      if (y > canvas.height && Math.random() > 0.975) drops[i] = 0;
      drops[i] += 0.7;
    }
    requestAnimationFrame(draw);
  }
  draw();
}

function showMistake(editor, answer, attempts, feedback, box, message) {
  window.showPythonMistake({
    editor: editor,
    answer: answer,
    attempts: attempts,
    feedback: feedback,
    solutionBox: box,
    solutionCode: box.querySelector("code"),
    useSolutionButton: box.querySelector("button"),
    message: message
  });
}

const wakeUpBtn = document.querySelector("#wake-up-btn, #wake_up_btn");
if (wakeUpBtn) wakeUpBtn.addEventListener("click", function () { showScene("intro"); });

document.querySelector("#accept_btn").addEventListener("click", function () {
  showScene("first-code");
});

const firstOutput = document.querySelector("#first-code-output");
const firstRunButton = document.querySelector("#run-first-code-button");
const continueButton = document.querySelector("#continue-to-explanation");
const firstSolutionBox = document.querySelector("#first-solution-box");
const expectedGreeting = "Hello World";
const greetingSolution = 'print("Hello World")';

firstRunButton.addEventListener("click", async function () {
  firstRunButton.disabled = true;
  firstOutput.textContent = "يجري تشغيل مفسّر بايثون لأول مرة...";
  const result = await window.pythonGame.run(firstEditor.getValue());
  firstRunButton.disabled = false;

  if (result.error) {
    firstAttempts += 1;
    firstOutput.textContent = window.showPythonError(firstEditor, result.error);
    showMistake(firstEditor, greetingSolution, firstAttempts, firstOutput, firstSolutionBox, firstOutput.textContent);
    continueButton.hidden = true;
    return;
  }

  firstOutput.textContent = result.result.output || "لم يطبع البرنامج أي شيء.";
  if ((result.result.output || "").trim() === expectedGreeting) {
    window.clearPythonError(firstEditor);
    firstAttempts = 0;
    continueButton.hidden = false;
    startMatrixRain();
    return;
  }

  firstAttempts += 1;
  firstOutput.textContent += "\nالمطلوب أن يظهر Hello World.";
  showMistake(firstEditor, greetingSolution, firstAttempts, firstOutput, firstSolutionBox, "الناتج لا يطابق الرسالة المطلوبة.");
  continueButton.hidden = true;
});

continueButton.addEventListener("click", function () { showScene("explanation-scene"); });
document.querySelector("#repeat-challenge-button").addEventListener("click", function () {
  showScene("repeat-code-scene");
});

const repeatFeedback = document.querySelector("#repeat-feedback");
const repeatSolutionBox = document.querySelector("#repeat-solution-box");
const repeatRunButton = document.querySelector("#check-repeat-button");

repeatRunButton.addEventListener("click", async function () {
  repeatRunButton.disabled = true;
  repeatFeedback.textContent = "يجري تشغيل مفسّر بايثون...";
  const result = await window.pythonGame.run(repeatEditor.getValue());
  repeatRunButton.disabled = false;

  if (result.error) {
    repeatAttempts += 1;
    const errorText = window.showPythonError(repeatEditor, result.error);
    showMistake(repeatEditor, greetingSolution, repeatAttempts, repeatFeedback, repeatSolutionBox, errorText);
    return;
  }

  if ((result.result.output || "").trim() === expectedGreeting) {
    window.clearPythonError(repeatEditor);
    window.saveLevelCompletion(1, ["print"]);
    showScene("complete-scene");
    return;
  }

  repeatAttempts += 1;
  showMistake(repeatEditor, greetingSolution, repeatAttempts, repeatFeedback, repeatSolutionBox, "الناتج لا يطابق الرسالة المطلوبة.");
});
