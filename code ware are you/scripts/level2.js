const scenes = document.querySelectorAll(".game > section");

function showScene(sceneId) {
  scenes.forEach(function (scene) {
    scene.hidden = scene.id !== sceneId;
  });
}

// حركة المطر الرقمي
const canvas = document.querySelector("#matrix-canvas");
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

function drawMatrix() {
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

  requestAnimationFrame(drawMatrix);
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);
drawMatrix();

// زر التطور يفتح قائمة الأدوات
document.querySelector("#evolve-button").addEventListener("click", function () {
  document.body.classList.add("evolving");

  setTimeout(function () {
    document.body.classList.remove("evolving");
    showScene("toolbox-scene");
  }, 900);
});

document
  .querySelector("#start-variable-lesson-button")
  .addEventListener("click", function () {
    showScene("variable-lesson-scene");
  });

document
  .querySelector("#start-variable-challenge-button")
  .addEventListener("click", function () {
    showScene("variable-challenge-scene");
  });

// أداة print() تضاف عند موضع المؤشر، ويصبح المؤشر داخل الأقواس
const codeInput = document.querySelector("#level2-code-input");

document
  .querySelectorAll("#variable-challenge-scene .tool-button")
  .forEach(function (button) {
    button.addEventListener("click", function () {
      const start = codeInput.selectionStart;
      const end = codeInput.selectionEnd;
      const snippet = button.dataset.code;

      codeInput.setRangeText(snippet, start, end, "end");

      if (snippet === "print()") {
        const cursorPosition = start + "print(".length;
        codeInput.setSelectionRange(cursorPosition, cursorPosition);
      }

      codeInput.focus();
    });
  });

// التحقق من التحدي وإظهار العالم وحفظ التقدم
document
  .querySelector("#run-level2-code-button")
  .addEventListener("click", function () {
    const answer = codeInput.value.trim().replace(/\r\n/g, "\n");
    const expected =
      'world = "The world is forming"\nprint(world)';
    const output = document.querySelector("#level2-output");

    if (answer !== expected) {
      output.textContent = "راجع اسم المتغير والقيمة وسطر print، ثم حاول مرة أخرى.";
      return;
    }

    output.textContent = "The world is forming";

    const progress = JSON.parse(
      localStorage.getItem("flappyCodeProgress") || "{}"
    );

    progress.level2Complete = true;
    progress.unlockedLevel = Math.max(progress.unlockedLevel || 1, 3);
    progress.unlockedTools = Array.from(
      new Set([...(progress.unlockedTools || ["print"]), "variable"])
    );

    localStorage.setItem("flappyCodeProgress", JSON.stringify(progress));

    const worldBackground = document.querySelector("#world-code-background");
    worldBackground.hidden = false;
    worldBackground.classList.add("visible");
    canvas.classList.add("fade-out");

    setTimeout(function () {
      showScene("level2-complete-scene");
    }, 1200);
  });