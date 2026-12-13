(function () {
  const scenes = Array.from(document.querySelectorAll(".game > section"));
  const energyCore = document.querySelector("#energy-core");
  const energyValue = document.querySelector("#energy-value");
  const exampleOutput = document.querySelector("#energy-example-output");
  const runExampleButton = document.querySelector("#run-energy-example-button");
  const runChallengeButton = document.querySelector("#run-level6-code-button");
  const feedback = document.querySelector("#level6-feedback");
  const output = document.querySelector("#level6-output");
  const attemptsLabel = document.querySelector("#level6-attempt-count");
  const solutionBox = document.querySelector("#level6-solution-box");
  const solutionCode = document.querySelector("#level6-solution-code");
  const useSolutionButton = document.querySelector("#use-level6-solution-button");
  const exampleAnswer = "print(7 / 2)\nprint(7 // 2)\nprint(7 % 2)\nprint(2 ** 3)\nprint((2 + 3) * 2)\npower = 4\npower += 2\nprint(power)";
  const challengeAnswer = "cells = 2\nenergy = cells ** 3\nper_cell = energy // 3\nleftover = energy % 3\n\nif per_cell >= 2:\n    print(leftover)\nelse:\n    print(0)";
  const expectedExample = "3.5\n3\n1\n8\n10\n6";
  let exampleEditor;
  let challengeEditor;
  let attempts = 0;

  function showScene(sceneId) {
    scenes.forEach(function (scene) { scene.hidden = scene.id !== sceneId; });
    const scene = document.getElementById(sceneId);
    if (scene && window.refreshPythonEditors) window.refreshPythonEditors(scene);
  }

  function setEnergy(value, fullyPowered) {
    energyValue.textContent = String(value);
    energyCore.classList.toggle("energy-core-active", Boolean(fullyPowered));
  }

  const exampleTextarea = document.querySelector("#energy-example-input");
  const challengeTextarea = document.querySelector("#level6-code-input");
  exampleEditor = window.createPythonEditor(exampleTextarea);
  challengeEditor = window.createPythonEditor(challengeTextarea);

  if (!exampleEditor || !challengeEditor || !window.pythonGame) {
    runExampleButton.disabled = true;
    runChallengeButton.disabled = true;
    exampleOutput.textContent = "تعذر تحميل محرر الكود أو مفسّر بايثون. تحقق من اتصال الإنترنت ثم أعد تحميل الصفحة.";
    return;
  }

  window.attachPythonTools(challengeEditor, "#energy-challenge-scene .tool-button");

  document.querySelector("#start-energy-lesson-button").addEventListener("click", function () {
    showScene("data-types-lesson-scene");
  });
  document.querySelector("#continue-to-arithmetic-button").addEventListener("click", function () {
    showScene("arithmetic-lesson-scene");
  });
  document.querySelector("#show-arithmetic-example-button").addEventListener("click", function () {
    showScene("energy-example-scene");
  });

  document.querySelector("#insert-energy-example-button").addEventListener("click", function () {
    exampleEditor.setValue(exampleAnswer);
    exampleEditor.focus();
  });
  document.querySelector("#insert-byte-example-button").addEventListener("click", function () {
    challengeEditor.setValue(challengeAnswer);
    challengeEditor.focus();
  });

  document.querySelector("#reset-level6-code-button").addEventListener("click", function () {
    challengeEditor.setValue("");
    feedback.textContent = "";
    output.textContent = "";
    solutionBox.hidden = true;
    useSolutionButton.hidden = true;
    window.clearPythonError(challengeEditor);
    challengeEditor.focus();
  });

  runExampleButton.addEventListener("click", async function () {
    runExampleButton.disabled = true;
    exampleOutput.textContent = "يجري تشغيل الأمثلة...";
    try {
      const response = await window.pythonGame.run(exampleEditor.getValue());
      if (response.error) {
        exampleOutput.textContent = window.showPythonError(exampleEditor, response.error);
        return;
      }
      window.clearPythonError(exampleEditor);
      const printed = (response.result.output || "").trim();
      exampleOutput.textContent = printed || "لم يطبع الكود نتيجة. جرّب استخدام print().";
      if (printed.split(/\r?\n/).join("\n") === expectedExample) {
        setEnergy(8, false);
        exampleOutput.textContent += "\nبايت: الآن عرفت كيف أستخدم الحساب لتوليد الطاقة.";
        document.querySelector("#continue-to-energy-challenge-button").hidden = false;
      }
    } catch (error) {
      exampleOutput.textContent = "تعذر تشغيل الأمثلة: " + error.message;
    } finally {
      runExampleButton.disabled = false;
    }
  });

  document.querySelector("#continue-to-energy-challenge-button").addEventListener("click", function () {
    showScene("energy-challenge-scene");
  });
  document.querySelector("#use-level6-solution-button").addEventListener("click", function () {
    challengeEditor.setValue(challengeAnswer);
    challengeEditor.focus();
    useSolutionButton.hidden = true;
  });

  function handleMistake(message) {
    attempts += 1;
    attemptsLabel.textContent = "المحاولات: " + attempts + " من 3";
    window.showPythonMistake({
      editor: challengeEditor,
      answer: challengeAnswer,
      attempts: attempts,
      limit: 3,
      feedback: feedback,
      solutionBox: solutionBox,
      solutionCode: solutionCode,
      useSolutionButton: useSolutionButton,
      message: message
    });
  }

  runChallengeButton.addEventListener("click", async function () {
    runChallengeButton.disabled = true;
    feedback.textContent = "يفحص بايت الحساب والشرط...";
    output.textContent = "";
    try {
      const code = challengeEditor.getValue();
      const response = await window.pythonGame.run(code);
      if (response.error) {
        output.textContent = window.showPythonError(challengeEditor, response.error);
        handleMistake("راجع السطر الأحمر وحاول إصلاح الخطأ.");
        return;
      }

      window.clearPythonError(challengeEditor);
      const printed = (response.result.output || "").trim();
      output.textContent = printed || "لم يظهر ناتج في الطرفية.";
      const hasExponent = code.includes("**");
      const hasFloorDivision = code.includes("//");
      const hasRemainder = /%(?!\s*=)/.test(code);
      const hasCondition = /\bif\b/.test(code);
      const hasPrint = /\bprint\s*\(/.test(code);

      if (hasExponent && hasFloorDivision && hasRemainder && hasCondition && hasPrint && printed === "2") {
        attempts = 0;
        window.saveLevelCompletion(6, ["int", "float", "+", "-", "*", "/", "//", "%", "**", "if"]);
        setEnergy("8", true);
        feedback.textContent = "نجحت! حسبت الطاقة واستخدمت if لتشغيل قلب المولّد.";
        output.textContent = "2\nقلب الطاقة يعمل بكامل قوته!";
        window.setTimeout(function () { showScene("level6-complete-scene"); }, 900);
        return;
      }

      if (!hasPrint || !printed) {
        handleMistake("أضف print() حتى يعرض المولّد نتيجة الحساب.");
      } else if (!hasCondition) {
        handleMistake("أضف شرط if ليقرر بايثون هل تكفي الطاقة لكل خلية.");
      } else if (!hasExponent || !hasFloorDivision || !hasRemainder) {
        handleMistake("استخدم ** للأس، و// للقسمة الصحيحة، و% لإيجاد الباقي.");
      } else {
        handleMistake("الناتج غير متوقع. راجع القيم والشرط، ثم جرّب مرة أخرى.");
      }
    } catch (error) {
      output.textContent = "تعذر تشغيل الكود: " + error.message;
      handleMistake("حاول تشغيل الكود مرة أخرى.");
    } finally {
      runChallengeButton.disabled = false;
    }
  });

  challengeEditor.addKeyMap({
    "Ctrl-Enter": function () {
      if (!runChallengeButton.disabled) runChallengeButton.click();
    }
  });
})();