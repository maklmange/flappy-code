const scenes = document.querySelectorAll(".game > section");

function showScene(sceneId) {
  scenes.forEach(function (scene) {
    scene.hidden = scene.id !== sceneId;
  });
}

document
  .querySelector("#learn-branches-button")
  .addEventListener("click", function () {
    showScene("branches-lesson-scene");
  });

document
  .querySelector("#unlock-branches-button")
  .addEventListener("click", function () {
    const progress = JSON.parse(
      localStorage.getItem("flappyCodeProgress") || "{}"
    );

    const tools = new Set(
      progress.unlockedTools || ["print", "variable", "if"]
    );

    tools.add("elif");
    tools.add("else");

    progress.unlockedTools = Array.from(tools);
    localStorage.setItem("flappyCodeProgress", JSON.stringify(progress));

    showScene("bridge-challenge-scene");

    const editor = document.querySelector("#level4-code-input");
    editor.focus();
  });

const editor = document.querySelector("#level4-code-input");

const toolSnippets = {
  print: "print()",
  variable: "name = value",
  if: "if energy >= 3:\n    ",
  elif: "\nelif energy >= 1:\n    ",
  else: "\nelse:\n    ",
  jump: "jump()",
  cross: "cross_carefully()",
  recharge: "recharge()"
};

document
  .querySelectorAll("#bridge-challenge-scene .tool-button")
  .forEach(function (button) {
    button.addEventListener("click", function () {
      const snippet = toolSnippets[button.dataset.tool];

      if (!snippet) {
        return;
      }

      const start = editor.selectionStart;
      const end = editor.selectionEnd;

      editor.setRangeText(snippet, start, end, "end");
      editor.focus();

      if (button.dataset.tool === "print") {
        const cursorPosition = start + "print(".length;
        editor.setSelectionRange(cursorPosition, cursorPosition);
      }
    });
  });

function isCorrectPlan() {
  const lines = editor.value
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter(function (line) {
      return line.trim() !== "";
    });

  return (
    lines.length === 6 &&
    lines[0].trim() === "if energy >= 3:" &&
    /^\s+jump\(\)$/.test(lines[1]) &&
    lines[2].trim() === "elif energy >= 1:" &&
    /^\s+cross_carefully\(\)$/.test(lines[3]) &&
    lines[4].trim() === "else:" &&
    /^\s+recharge\(\)$/.test(lines[5])
  );
}

async function animateBridge() {
  const bridgeParts = document.querySelectorAll(".bridge-part");
  const feedback = document.querySelector("#level4-feedback");

  const messages = [
    "الطاقة 3: بايت يقفز فوق الفجوة!",
    "الطاقة 1: بايت يعبر بحذر.",
    "الطاقة 0: بايت يعيد شحن طاقته."
  ];

  for (let i = 0; i < bridgeParts.length; i++) {
    bridgeParts[i].classList.add("is-active");
    feedback.textContent = messages[i];

    await new Promise(function (resolve) {
      setTimeout(resolve, 700);
    });

    bridgeParts[i].classList.remove("is-active");
    bridgeParts[i].classList.add("is-crossed");
  }

  const progress = JSON.parse(
    localStorage.getItem("flappyCodeProgress") || "{}"
  );

  progress.level4Complete = true;
  progress.unlockedLevel = Math.max(progress.unlockedLevel || 1, 5);

  localStorage.setItem("flappyCodeProgress", JSON.stringify(progress));
  showScene("level4-complete-scene");
}

document
  .querySelector("#run-level4-code-button")
  .addEventListener("click", function () {
    const feedback = document.querySelector("#level4-feedback");

    if (!isCorrectPlan()) {
      feedback.textContent =
        "راجع ترتيب if وelif وelse، وتأكد أن كل حركة داخل فرعها.";
      return;
    }

    animateBridge();
  });