(function () {
  const scenes = Array.from(document.querySelectorAll(".game > section"));
  const countInput = document.querySelector("#cell-count-input");
  const conversionStatus = document.querySelector("#input-conversion-status");
  const limitMessage = document.querySelector("#network-limit-message");
  const cells = Array.from(document.querySelectorAll("#cell-grid .network-cell"));
  const counter = document.querySelector("#charge-counter");
  const progressBar = document.querySelector("#charge-progressbar");
  const progressFill = document.querySelector("#charge-progress-fill");
  const challengeEditor = window.createPythonEditor(document.querySelector("#level7-code-input"));
  const inputEditor = window.createPythonEditor(document.querySelector("#input-demo-code"));
  const forEditor = window.createPythonEditor(document.querySelector("#for-demo-code"));
  const runButton = document.querySelector("#run-level7-code-button");
  const feedback = document.querySelector("#level7-feedback");
  const output = document.querySelector("#level7-output");
  const attemptsLabel = document.querySelector("#level7-attempt-count");
  const solutionBox = document.querySelector("#level7-solution-box");
  const solutionCode = document.querySelector("#level7-solution-code");
  const useSolutionButton = document.querySelector("#use-level7-solution-button");
  const completeMessage = document.querySelector("#level7-complete-message");
  const inputDemoValue = document.querySelector("#input-demo-value");
  const inputDemoOutput = document.querySelector("#input-demo-output");
  const inputDemoProgress = document.querySelector("#input-demo-progress");
  const forDemoOutput = document.querySelector("#for-demo-output");
  const forDemoProgress = document.querySelector("#for-demo-progress");
  const exampleCode = 'requested = int(input("كم خلية نشحن؟ "))\nif requested > 6:\n    requested = 6\n\nfor cell in range(requested):\n    recharge()';
  const rawInputExample = 'answer = input("اكتب رقمًا: ")\nprint(answer)\nprint(type(answer).__name__)';
  const intInputExample = 'answer_text = input("اكتب رقمًا: ")\ncount = int(answer_text)\nprint(count)\nprint(type(count).__name__)';
  const forExample = 'for cell in range(4):\n    print("شحن الخلية", cell + 1)';
  const expectedForOutput = ["شحن الخلية 1", "شحن الخلية 2", "شحن الخلية 3", "شحن الخلية 4"].join("\n");
  let currentInputExample = "raw";
  const completedInputExamples = { raw: false, converted: false };
  let attempts = 0;

  function showScene(sceneId) {
    scenes.forEach(function (scene) { scene.hidden = scene.id !== sceneId; });
    const scene = document.getElementById(sceneId);
    if (scene && window.refreshPythonEditors) window.refreshPythonEditors(scene);
  }

  function updateInputMessage() {
    const rawValue = countInput.value.trim();
    const numericValue = Number(rawValue);
    limitMessage.textContent = "";
    if (!rawValue || !Number.isInteger(numericValue) || numericValue < 1) {
      conversionStatus.textContent = "أدخل عددًا صحيحًا أكبر من صفر.";
      return;
    }
    conversionStatus.textContent = "ستقرأ input() النص «" + rawValue + "»، ثم يحوّله int() إلى العدد الصحيح " + numericValue + ".";
    if (numericValue > 6) limitMessage.textContent = "الشبكة فيها 6 خلايا فقط؛ أضف if لتحديد العدد الأقصى إلى 6.";
  }

  function resetGrid() {
    cells.forEach(function (cell) { cell.classList.remove("charged", "active", "lit"); });
    counter.textContent = "الخلايا المشحونة: 0 / 6";
    progressFill.style.width = "0%";
    progressBar.setAttribute("aria-valuenow", "0");
  }

  function updateChargeProgress(chargedCount) {
    const boundedCount = Math.min(chargedCount, cells.length);
    counter.textContent = "الخلايا المشحونة: " + boundedCount + " / " + cells.length;
    progressFill.style.width = (boundedCount / cells.length) * 100 + "%";
    progressBar.setAttribute("aria-valuenow", String(boundedCount));
  }

  function delay(milliseconds) {
    return new Promise(function (resolve) { window.setTimeout(resolve, milliseconds); });
  }

  async function animateCharging(count) {
    resetGrid();
    for (let index = 0; index < Math.min(count, cells.length); index += 1) {
      cells[index].classList.add("charged");
      updateChargeProgress(index + 1);
      await delay(420);
    }
  }

  function actionsFrom(result) {
    return Array.isArray(result && result.actions) ? result.actions : [];
  }

  async function runWithInput(code, value) {
    return window.pythonGame.run(code, {}, String(value));
  }

  function handleMistake(message) {
    attempts += 1;
    attemptsLabel.textContent = "المحاولات: " + attempts + " من 3";
    window.showPythonMistake({
      editor: challengeEditor,
      answer: exampleCode,
      attempts: attempts,
      limit: 3,
      feedback: feedback,
      solutionBox: solutionBox,
      solutionCode: solutionCode,
      useSolutionButton: useSolutionButton,
      message: message
    });
  }

  document.querySelector("#start-level7-button").addEventListener("click", function () {
    showScene("input-lesson-scene");
  });
  document.querySelector("#continue-to-input-practice-button").addEventListener("click", function () {
    showScene("input-practice-scene");
  });
  document.querySelector("#show-raw-input-example-button").addEventListener("click", function () {
    currentInputExample = "raw";
    inputEditor.setValue(rawInputExample);
    inputDemoOutput.textContent = "";
    inputEditor.focus();
  });
  document.querySelector("#show-int-input-example-button").addEventListener("click", function () {
    currentInputExample = "converted";
    inputEditor.setValue(intInputExample);
    inputDemoOutput.textContent = "";
    inputEditor.focus();
  });
  document.querySelector("#run-input-example-button").addEventListener("click", async function () {
    if (!inputDemoValue.value.trim()) {
      inputDemoProgress.textContent = "اكتب قيمة في مربع الإدخال أولًا.";
      inputDemoValue.focus();
      return;
    }
    const button = document.querySelector("#run-input-example-button");
    button.disabled = true;
    try {
      const response = await window.pythonGame.run(inputEditor.getValue(), {}, inputDemoValue.value);
      if (response.error) {
        inputDemoOutput.textContent = window.showPythonError(inputEditor, response.error);
        inputDemoProgress.textContent = "جرّب رقمًا صحيحًا عند اختبار int().";
        return;
      }
      window.clearPythonError(inputEditor);
      const printed = (response.result.output || "").trim();
      inputDemoOutput.textContent = printed || "لم يطبع المثال نتيجة.";
      if (currentInputExample === "raw" && printed.endsWith("str")) {
        completedInputExamples.raw = true;
        inputDemoProgress.textContent = "لاحظ: input() أعادت نصًا من النوع str.";
      } else if (currentInputExample === "converted" && printed.endsWith("int")) {
        completedInputExamples.converted = true;
        inputDemoProgress.textContent = "رائع! int() حوّلت النص إلى عدد صحيح من النوع int.";
      }
      if (completedInputExamples.raw && completedInputExamples.converted) {
        document.querySelector("#continue-to-for-lesson-button").hidden = false;
        inputDemoProgress.textContent += " جربت المثالين؛ يمكنك المتابعة إلى for.";
      }
    } catch (error) {
      inputDemoOutput.textContent = "تعذر تشغيل المثال: " + error.message;
    } finally {
      button.disabled = false;
    }
  });
  document.querySelector("#continue-to-for-lesson-button").addEventListener("click", function () {
    showScene("for-lesson-scene");
  });
  document.querySelector("#continue-to-for-practice-button").addEventListener("click", function () {
    showScene("for-practice-scene");
  });
  document.querySelector("#insert-for-example-button").addEventListener("click", function () {
    forEditor.setValue(forExample);
    forEditor.focus();
  });
  document.querySelector("#run-for-example-button").addEventListener("click", async function () {
    const button = document.querySelector("#run-for-example-button");
    button.disabled = true;
    forDemoOutput.textContent = "يجري تشغيل الحلقة...";
    try {
      const response = await window.pythonGame.run(forEditor.getValue());
      if (response.error) {
        forDemoOutput.textContent = window.showPythonError(forEditor, response.error);
        forDemoProgress.textContent = "تأكد من النقطتين بعد for ومن المسافة البادئة.";
        return;
      }
      window.clearPythonError(forEditor);
      const printed = (response.result.output || "").trim();
      forDemoOutput.textContent = printed || "لم تطبع الحلقة نتيجة.";
      if (printed === expectedForOutput) {
        forDemoProgress.textContent = "أحسنت! تكرر السطر أربع مرات، وتغير رقم الخلية في كل دورة.";
        document.querySelector("#continue-to-network-button").hidden = false;
      } else {
        forDemoProgress.textContent = "راقب عدد التكرارات وتأكد أن print() مزاحة إلى داخل الحلقة.";
      }
    } catch (error) {
      forDemoOutput.textContent = "تعذر تشغيل الحلقة: " + error.message;
    } finally {
      button.disabled = false;
    }
  });
  document.querySelector("#continue-to-network-button").addEventListener("click", function () {
    showScene("network-challenge-scene");
    updateInputMessage();
  });

  countInput.addEventListener("input", updateInputMessage);
  updateInputMessage();
  window.attachPythonTools(challengeEditor, "#network-challenge-scene .tool-button");
  document.querySelector("#insert-level7-example-button").addEventListener("click", function () {
    challengeEditor.setValue(exampleCode);
    challengeEditor.focus();
  });
  document.querySelector("#reset-level7-code-button").addEventListener("click", function () {
    challengeEditor.setValue("");
    feedback.textContent = "";
    output.textContent = "";
    attempts = 0;
    attemptsLabel.textContent = "المحاولات: 0 من 3";
    solutionBox.hidden = true;
    useSolutionButton.hidden = true;
    resetGrid();
    window.clearPythonError(challengeEditor);
    challengeEditor.focus();
  });
  useSolutionButton.addEventListener("click", function () {
    challengeEditor.setValue(exampleCode);
    challengeEditor.focus();
    useSolutionButton.hidden = true;
  });

  runButton.addEventListener("click", async function () {
    const requestedCount = Number(countInput.value);
    if (!Number.isInteger(requestedCount) || requestedCount < 1) {
      updateInputMessage();
      feedback.textContent = "أدخل عددًا صحيحًا من 1 أو أكثر قبل تشغيل البرنامج.";
      countInput.focus();
      return;
    }
    runButton.disabled = true;
    resetGrid();
    feedback.textContent = "بايت يختبر البرنامج عند إجابتك ثم عند عدد آخر ليتأكد أن الحلقة تتبع input().";
    output.textContent = "يجري تشغيل الكود...";
    limitMessage.textContent = requestedCount > 6 ? "تم استلام " + requestedCount + "؛ استخدم if لشحن 6 خلايا كحد أقصى." : "";

    try {
      const code = challengeEditor.getValue();
      const actualResponse = await runWithInput(code, requestedCount);
      if (actualResponse.error) {
        output.textContent = window.showPythonError(challengeEditor, actualResponse.error);
        handleMistake("راجع السطر الأحمر. input() تعيد نصًا؛ حوّله إلى عدد باستخدام int().");
        return;
      }
      window.clearPythonError(challengeEditor);
      const effectiveCount = Math.min(requestedCount, 6);
      const actualActions = actionsFrom(actualResponse.result);
      const probeCount = effectiveCount === 2 ? 4 : 2;
      const probeResponse = await runWithInput(code, probeCount);
      const probeActions = probeResponse.error ? [] : actionsFrom(probeResponse.result);
      const actualCorrect = actualActions.length === effectiveCount && actualActions.every(function (action) { return action === "recharge"; });
      const probeCorrect = !probeResponse.error && probeActions.length === probeCount && probeActions.every(function (action) { return action === "recharge"; });
      const hasInput = /\binput\s*\(/.test(code);
      const hasInt = /\bint\s*\(/.test(code);
      const hasFor = /\bfor\b/.test(code);
      const hasRange = /\brange\s*\(/.test(code);
      const hasRecharge = /\brecharge\s*\(/.test(code);
      const capsAtSix = requestedCount <= 6 || (actualActions.length === 6 && /\bif\b/.test(code));

      if (hasInput && hasInt && hasFor && hasRange && hasRecharge && actualCorrect && probeCorrect && capsAtSix) {
        attempts = 0;
        attemptsLabel.textContent = "اكتمل التحدي";
        conversionStatus.textContent = "تم استقبال النص «" + requestedCount + "» وتحويله بـ int() إلى العدد الصحيح " + requestedCount + ".";
        if (requestedCount > 6) limitMessage.textContent = "أدخلت " + requestedCount + "؛ حدّد if الشحن إلى 6 خلايا لحماية الشبكة.";
        const printed = (actualResponse.result.output || "").trim();
        output.textContent = (printed ? printed + "\n" : "") + "بايت يشحن " + effectiveCount + " خلايا...";
        feedback.textContent = "أحسنت! استقبلت العدد وحولته، ثم كررت أمر الشحن لكل خلية.";
        await animateCharging(effectiveCount);
        completeMessage.textContent = "بايت: أدخلت " + requestedCount + "، وحوّلته إلى عدد، وشحنت " + effectiveCount + " من أصل 6 خلايا.";
        window.saveLevelCompletion(7, ["input", "int", "for", "range"]);
        window.setTimeout(function () { showScene("level7-complete-scene"); }, 650);
        return;
      }

      const printed = (actualResponse.result.output || "").trim();
      output.textContent = printed || "لم يطبع الكود نتيجة؛ راقب الخلايا ومؤشر التقدم.";
      if (!hasInput) handleMistake("ابدأ بـ input() لقراءة العدد الذي أدخلته.");
      else if (!hasInt) handleMistake("input() تعيد نصًا. استخدم int(input(...)) لتحويله إلى عدد.");
      else if (!hasFor || !hasRange) handleMistake("استخدم for مع range(count) لتكرار الشحن بعدد الخلايا.");
      else if (!hasRecharge) handleMistake("ضع recharge() داخل الحلقة بمسافة بادئة من أربع مسافات.");
      else if (requestedCount > 6 && !capsAtSix) handleMistake("الشبكة فيها ست خلايا فقط. استخدم if لتقليص العدد قبل الحلقة.");
      else handleMistake("اجعل الحلقة تتبع العدد المدخل. اختبرها بعدد آخر وتأكد من مرات استدعاء recharge().");
    } catch (error) {
      output.textContent = "تعذر تشغيل الكود: " + error.message;
      handleMistake("تحقق من اتصال المفسّر وحاول مرة أخرى.");
    } finally {
      runButton.disabled = false;
    }
  });

  challengeEditor.addKeyMap({
    "Ctrl-Enter": function () { if (!runButton.disabled) runButton.click(); }
  });
})();