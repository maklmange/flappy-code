const scenes = document.querySelectorAll(".game > section");

function showScene(sceneId) {
  scenes.forEach(function (scene) {
    scene.hidden = scene.id !== sceneId;
  });
}

// رسم مطر الماتركس عند فتح المرحلة
const canvas = document.querySelector("#matrix-canvas");
const context = canvas.getContext("2d");
const fontSize = 16;
let columns = 0;
let drops = [];

function resizeMatrix() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  columns = Math.floor(canvas.width / fontSize);

  drops = Array.from({ length: columns }, function () {
    return Math.random() * -20;
  });
}

function drawMatrix() {
  context.fillStyle = "rgba(5, 7, 10, 0.14)";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.font = fontSize + 'px "Fira Code", Consolas, monospace';

  for (let i = 0; i < drops.length; i++) {
    const character = Math.random() > 0.5 ? "1" : "0";
    const x = i * fontSize;
    const y = drops[i] * fontSize;

    context.fillStyle = i % 7 === 0 ? "#79c0ff" : "#2ea043";
    context.fillText(character, x, y);

    if (y > canvas.height && Math.random() > 0.975) {
      drops[i] = 0;
    }

    drops[i] += 0.7;
  }

  requestAnimationFrame(drawMatrix);
}

resizeMatrix();
window.addEventListener("resize", resizeMatrix);
drawMatrix();

// الانتقال من البوابة إلى درس if
document
  .querySelector("#learn-if-button")
  .addEventListener("click", function () {
    showScene("if-lesson-scene");
  });

// فتح قائمة الأدوات بعد الدرس، ثم إظهار التحدي
document
  .querySelector("#unlock-if-button")
  .addEventListener("click", function () {
    const progress = JSON.parse(
      localStorage.getItem("flappyCodeProgress") || "{}"
    );

    const tools = new Set(progress.unlockedTools || ["print", "variable"]);
    tools.add("if");
    progress.unlockedTools = Array.from(tools);

    localStorage.setItem("flappyCodeProgress", JSON.stringify(progress));
    showScene("gate-challenge-scene");

    const codeInput = document.querySelector("#level3-code-input");
    codeInput.focus();
    codeInput.setSelectionRange(codeInput.value.length, codeInput.value.length);
  });

// إدراج أدوات القائمة عند موضع المؤشر
const codeInput = document.querySelector("#level3-code-input");

document
  .querySelectorAll("#gate-challenge-scene .tool-button")
  .forEach(function (button) {
    button.addEventListener("click", function () {
      const start = codeInput.selectionStart;
      const end = codeInput.selectionEnd;
      let snippet = "";

      if (button.dataset.tool === "print") {
        snippet = "print()";
      } else if (button.dataset.tool === "variable") {
        snippet = "name = value";
      } else if (button.dataset.tool === "if") {
        snippet = "\nif power >= 3:\n    ";
      } else if (button.dataset.tool === "open-gate") {
        snippet = "open_gate()";
      }

      codeInput.setRangeText(snippet, start, end, "end");

      if (button.dataset.tool === "print") {
        const cursorPosition = start + "print(".length;
        codeInput.setSelectionRange(cursorPosition, cursorPosition);
      }

      codeInput.focus();
    });
  });

// تشغيل التحدي والتحقق من الشرط
document
  .querySelector("#run-level3-code-button")
  .addEventListener("click", function () {
    const lines = codeInput.value
      .replace(/\r\n/g, "\n")
      .split("\n")
      .filter(function (line) {
        return line.trim() !== "";
      });

    const correctCode =
      lines.length === 3 &&
      lines[0].trim() === "power = 3" &&
      lines[1].trim() === "if power >= 3:" &&
      /^\s+open_gate\(\)$/.test(lines[2]);

    const feedback = document.querySelector("#level3-feedback");

    if (!correctCode) {
      feedback.textContent =
        "راجع شرط الطاقة، وتأكد أن open_gate() داخل if بمسافة بادئة.";
      return;
    }

    const gate = document.querySelector("#gate");
    const gateStatus = document.querySelector("#gate-status");
    const livingBackground = document.querySelector(
      "#living-code-background"
    );

    gateStatus.textContent = "[ OPEN ]";
    gate.classList.add("gate--open");
    canvas.classList.add("fade-out");

    livingBackground.hidden = false;

    const progress = JSON.parse(
      localStorage.getItem("flappyCodeProgress") || "{}"
    );

    progress.level3Complete = true;
    progress.unlockedLevel = Math.max(progress.unlockedLevel || 1, 4);
    progress.unlockedTools = Array.from(
      new Set([...(progress.unlockedTools || ["print", "variable"]), "if"])
    );

    localStorage.setItem("flappyCodeProgress", JSON.stringify(progress));

    setTimeout(function () {
      showScene("world-reveal-scene");
    }, 1200);
  });