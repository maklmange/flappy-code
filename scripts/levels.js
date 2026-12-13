const STORAGE_KEY = "flappyCodeProgress";

const levels = [
  {
    id: "level1",
    number: 1,
    title: "level 1 : hello world",
    path: "./levels/level1.html"
  },
  {
    id: "level-2",
    number: 2,
    title: "level 2 : variables",
    path: "./levels/level2.html"
  },
  {
    id: "level-3",
    number: 3,
    title: "level 3 : if",
    path: "./levels/level3.html"
  },
  {
    id: "level-4",
    number: 4,
    title: "level 4 : elif else",
    path: "./levels/level4.html"
  },
  {
    id: "level-5",
    number: 5,
    title: "level 5 : boss fight",
    path: "./levels/level5.html"
  },
  {
    id: "level-6",
    number: 6,
    path:"./levels/level6.html",
    title: "level 6 type of date and math"
  },
  {
    id: "level-7",
    number: 7,
    title: "level 7 for and input",
    path: "./levels/level7.html"
  },
  {
    id: "level-8",
    number: 8,
    title: "level 8 while loops",
    path: "./levels/level8.html"
  },
  {
    id: "level-9",
    number: 9,
    title: "level 9 def",
    path: "./levels/level9.html"
  },
  {
    id: "level-10",
    number: 10,
    title: "level 10 boss fight 2",
    path: "./levels/level10.html"
  }
];

function readProgress() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const progress = saved ? JSON.parse(saved) : {};

    if (progress && typeof progress === "object" && !Array.isArray(progress)) {
      return progress;
    }
  } catch (error) {
    console.error("تعذر قراءة التقدم المحفوظ:", error);
  }

  return {};
}

function getHighestUnlockedLevel(progress) {
  const savedLevel = Number(progress.unlockedLevel) || 1;
  let highestUnlocked = Math.max(1, savedLevel);

  // يستعيد التقدم من المراحل المكتملة، حتى لو كانت قيمة unlockedLevel قديمة.
  levels.forEach(function (level) {
    if (progress["level" + level.number + "Complete"] === true) {
      highestUnlocked = Math.max(highestUnlocked, level.number + 1);
    }
  });

  return highestUnlocked;
}

function updateLevelButtons() {
  const progress = readProgress();
  const highestUnlocked = getHighestUnlockedLevel(progress);

  levels.forEach(function (level) {
    const button = document.getElementById(level.id);

    if (!button) {
      return;
    }

    const isUnlocked = level.number <= highestUnlocked;

    button.disabled = !isUnlocked;
    button.textContent = isUnlocked ? level.title : "🔒 " + level.title;
    button.onclick = isUnlocked
      ? function () {
          window.location.href = level.path;
        }
      : null;
  });
}

updateLevelButtons();
window.addEventListener("pageshow", updateLevelButtons);
const resetButton = document.querySelector("#reset-progress-button");

if (resetButton) {
  resetButton.addEventListener("click", function () {
    const confirmed = window.confirm("هل تريد إعادة ضبط تقدم اللعبة بالكامل؟");

    if (confirmed) {
      localStorage.removeItem(STORAGE_KEY);
      updateLevelButtons();
    }
  });
}