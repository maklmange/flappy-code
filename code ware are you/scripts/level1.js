const scenes = document.querySelectorAll(".game > section");
let matrixStarted = false;

function showScene(sceneId) {
  scenes.forEach(function (scene) {
    scene.hidden = scene.id !== sceneId;
  });
}

function startMatrixRain() {
  const canvas = document.getElementById("matrix-canvas");
  if (!canvas || matrixStarted) return;
  matrixStarted = true;

  canvas.hidden = false;
  requestAnimationFrame(function () {
    canvas.classList.add("active");
  });

  const ctx = canvas.getContext("2d");
  const fontSize = 16;
  let columns = 0;
  let drops = [];

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    columns = Math.floor(canvas.width / fontSize);
    drops = Array.from({ length: columns }, function () {
      return Math.random() * -20;
    });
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

      if (y > canvas.height && Math.random() > 0.975) {
        drops[i] = 0;
      }
      drops[i] += 0.7;
    }

    requestAnimationFrame(draw);
  }

  draw();
}

const wakeUpBtn =
  document.querySelector("#wake-up-btn") ||
  document.querySelector("#wake_up_btn");

if (wakeUpBtn) {
  wakeUpBtn.addEventListener("click", function () {
    showScene("intro");
  });
}

document.querySelector("#accept_btn").addEventListener("click", function () {
  showScene("first-code");
});

const firstCodeInput = document.querySelector("#first-code-input");
const firstOutput = document.querySelector("#first-code-output");
const continueButton = document.querySelector("#continue-to-explanation");

document
  .querySelector("#run-first-code-button")
  .addEventListener("click", function () {
    const answer = firstCodeInput.value.trim();

    if (answer === 'print("Hello World")') {
      firstOutput.textContent = "Hello World";
      continueButton.hidden = false;
      startMatrixRain();
    } else {
      firstOutput.textContent = 'جرّب كتابة: print("Hello World")';
      continueButton.hidden = true;
    }
  });

continueButton.addEventListener("click", function () {
  showScene("explanation-scene");
});

document
  .querySelector("#repeat-challenge-button")
  .addEventListener("click", function () {
    showScene("repeat-code-scene");
  });

document
  .querySelector("#check-repeat-button")
  .addEventListener("click", function () {
    const answer = document
      .querySelector("#repeat-code-input")
      .value.trim();

    const feedback = document.querySelector("#repeat-feedback");

    if (answer === 'print("Hello World")') {
      const progress = JSON.parse(
        localStorage.getItem("flappyCodeProgress") || "{}"
      );

      progress.level1Complete = true;
      progress.unlockedLevel = 2;

      localStorage.setItem("flappyCodeProgress", JSON.stringify(progress));
      showScene("complete-scene");
    } else {
      feedback.textContent = "ليس تمامًا، حاول كتابة السطر مرة أخرى.";
    }
  });