(function () {
  const scenes = Array.from(document.querySelectorAll(".game > section"));
  const exampleEditor = window.createPythonEditor(document.querySelector("#while-example-input"));
  const challengeEditor = window.createPythonEditor(document.querySelector("#level8-code-input"));
  const input = document.querySelector("#instability-input");
  const inputStatus = document.querySelector("#instability-input-status");
  const meter = document.querySelector("#instability-meter");
  const meterValue = document.querySelector("#instability-value");
  const stabilityStatus = document.querySelector("#stability-status");
  const warning = document.querySelector("#infinite-loop-warning");
  const runButton = document.querySelector("#run-level8-code-button");
  const feedback = document.querySelector("#level8-feedback");
  const output = document.querySelector("#level8-output");
  const attemptsLabel = document.querySelector("#level8-attempt-count");
  const solutionBox = document.querySelector("#level8-solution-box");
  const solutionCode = document.querySelector("#level8-solution-code");
  const useSolutionButton = document.querySelector("#use-level8-solution-button");
  const exampleOutput = document.querySelector("#while-example-output");
  const exampleFeedback = document.querySelector("#while-example-feedback");
  const exampleValue = document.querySelector("#example-instability-value");
  const exampleMeter = exampleValue.closest(".instability-display");
  const exampleCode = 'instability = int(input("درجة الاضطراب؟ "))\nwhile instability > 0:\n    stabilize()\n    print(instability)\n    instability -= 1\nprint("Power stable")';
  const demoCode = 'instability = 3\nwhile instability > 0:\n    stabilize()\n    print(instability)\n    instability -= 1\nprint("Power stable")';
  let attempts = 0;

  function showScene(sceneId) {
    scenes.forEach(function (scene) { scene.hidden = scene.id !== sceneId; });
    const scene = document.getElementById(sceneId);
    if (scene && window.refreshPythonEditors) window.refreshPythonEditors(scene);
  }

  function setMeter(container, value, valueElement) {
    const current = Math.max(0, Math.min(5, Number(value) || 0));
    valueElement.textContent = String(current);
    container.classList.remove("instability-danger", "instability-warning", "instability-stable");
    if (current === 0) container.classList.add("instability-stable");
    else if (current <= 2) container.classList.add("instability-warning");
    else container.classList.add("instability-danger");
    if (container.hasAttribute("aria-valuenow")) container.setAttribute("aria-valuenow", String(current));
  }

  function updateSelectedValue() {
    const value = Number(input.value);
    if (!Number.isInteger(value) || value < 1 || value > 5) {
      inputStatus.textContent = "اختر عددًا صحيحًا من 1 إلى 5.";
      return;
    }
    inputStatus.textContent = "سيرى البرنامج النص «" + value + "»، ثم يحوّله int() إلى العدد الصحيح " + value + ".";
    setMeter(meter, value, meterValue);
    stabilityStatus.textContent = "الطاقة غير مستقرة: " + value + " درجات اضطراب.";
  }

  function wait(milliseconds) {
    return new Promise(function (resolve) { window.setTimeout(resolve, milliseconds); });
  }

  function isStabilizeActionList(result, expectedCount) {
    const actions = result && Array.isArray(result.actions) ? result.actions : [];
    return actions.length === expectedCount && actions.every(function (action) { return action === "stabilize"; });
  }

  function whileProgress(code) {
    const lines = code.split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      const match = lines[index].match(/^(\s*)while\s+([A-Za-z_]\w*)\s*>\s*0\s*:/);
      if (!match) continue;
      const indent = match[1].length;
      const variable = match[2].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const body = [];
      for (let bodyIndex = index + 1; bodyIndex < lines.length; bodyIndex += 1) {
        const line = lines[bodyIndex];
        if (line.trim() && (line.match(/^\s*/)[0].length <= indent)) break;
        body.push(line);
      }
      const bodyText = body.join("\n");
      const decreases = new RegExp("(?:^|\\n)\\s*" + variable + "\\s*(?:-=\\s*\\d+|=\\s*" + variable + "\\s*-\\s*\\d+)").test(bodyText);
      return { found: true, variable: match[2], decreases: decreases };
    }
    return { found: false, variable: "instability", decreases: false };
  }

  function showInfiniteLoopWarning(code) {
    const hasWhile = /\bwhile\b/.test(code);
    const progress = whileProgress(code);
    if (!hasWhile) {
      warning.hidden = true;
      return { safe: false, message: "استخدم while لمواصلة التثبيت ما دام الاضطراب أكبر من صفر." };
    }
    if (!progress.found || !progress.decreases) {
      warning.hidden = false;
      warning.textContent = "تنبيه بايت: لم أجد إنقاصًا لمتغير شرط while داخل الحلقة. أضف «" + (progress.variable || "instability") + " -= 1» حتى تتوقف الحلقة؛ لن أشغّلها قبل ذلك.";
      return { safe: false, message: "أصلح الحلقة أولًا حتى لا تستمر بلا نهاية." };
    }
    warning.hidden = true;
    return { safe: true, variable: progress.variable };
  }

  async function animateMeter(container, valueElement, startValue) {
    for (let value = startValue; value > 0; value -= 1) {
      setMeter(container, value, valueElement);
      await wait(520);
    }
    setMeter(container, 0, valueElement);
  }

  function countAttempts(message) {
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

  document.querySelector("#start-level8-button").addEventListener("click", function () {
    showScene("while-lesson-scene");
  });
  document.querySelector("#continue-to-while-example-button").addEventListener("click", function () {
    showScene("while-example-scene");
    exampleEditor.setValue(demoCode);
  });
  document.querySelector("#run-while-example-button").addEventListener("click", async function () {
    const button = document.querySelector("#run-while-example-button");
    const code = exampleEditor.getValue();
    const safety = showInfiniteLoopWarning(code);
    if (!safety.safe) {
      exampleFeedback.textContent = safety.message;
      return;
    }
    button.disabled = true;
    exampleOutput.textContent = "يجري تثبيت النبض...";
    exampleFeedback.textContent = "";
    try {
      const response = await window.pythonGame.run(code);
      if (response.error) {
        exampleOutput.textContent = window.showPythonError(exampleEditor, response.error);
        exampleFeedback.textContent = "افحص الشرط وتأكد أن instability ينقص داخل الحلقة.";
        return;
      }
      window.clearPythonError(exampleEditor);
      const printed = (response.result.output || "").trim();
      exampleOutput.textContent = printed || "لم يطبع المثال أي نتيجة.";
      const valid = isStabilizeActionList(response.result, 3) && printed.endsWith("Power stable");
      if (valid) {
        await animateMeter(exampleMeter, exampleValue, 3);
        exampleFeedback.textContent = "لاحظ: انخفضت القيمة 3 ثم 2 ثم 1، فتوقف while عند الصفر.";
        document.querySelector("#continue-to-stability-challenge-button").hidden = false;
      } else {
        exampleFeedback.textContent = "يجب أن تتكرر stabilize() ثلاث مرات وأن يصل الاضطراب إلى الصفر.";
      }
    } catch (error) {
      exampleOutput.textContent = "تعذر تشغيل المثال: " + error.message;
    } finally {
      button.disabled = false;
    }
  });

  document.querySelectorAll(".instability-preset").forEach(function (button) {
    button.addEventListener("click", function () {
      input.value = button.dataset.value;
      updateSelectedValue();
    });
  });
  input.addEventListener("input", updateSelectedValue);
  updateSelectedValue();

  document.querySelector("#continue-to-stability-challenge-button").addEventListener("click", function () {
    showScene("stability-challenge-scene");
    updateSelectedValue();
  });
  window.attachPythonTools(challengeEditor, "#stability-challenge-scene .tool-button");
  document.querySelector("#insert-level8-example-button").addEventListener("click", function () {
    challengeEditor.setValue(exampleCode);
    challengeEditor.focus();
  });
  document.querySelector("#reset-level8-code-button").addEventListener("click", function () {
    challengeEditor.setValue("");
    feedback.textContent = "";
    output.textContent = "";
    warning.hidden = true;
    solutionBox.hidden = true;
    useSolutionButton.hidden = true;
    attempts = 0;
    attemptsLabel.textContent = "المحاولات: 0 من 3";
    window.clearPythonError(challengeEditor);
    challengeEditor.focus();
  });
  useSolutionButton.addEventListener("click", function () {
    challengeEditor.setValue(exampleCode);
    challengeEditor.focus();
    useSolutionButton.hidden = true;
  });

  document.querySelector("#run-level8-code-button").addEventListener("click", async function () {
    const startValue = Number(input.value);
    if (!Number.isInteger(startValue) || startValue < 1 || startValue > 5) {
      updateSelectedValue();
      feedback.textContent = "اختر مستوى اضطراب صحيحًا من 1 إلى 5.";
      input.focus();
      return;
    }

    const code = challengeEditor.getValue();
    const safety = showInfiniteLoopWarning(code);
    if (!safety.safe) {
      feedback.textContent = safety.message;
      return;
    }

    const runButton = document.querySelector("#run-level8-code-button");
    runButton.disabled = true;
    feedback.textContent = "يفحص بايت الحلقة عند قيمتك وعند قيمة مختلفة.";
    output.textContent = "يجري تشغيل الكود...";
    stabilityStatus.textContent = "النبض قيد التثبيت...";
    try {
      const response = await window.pythonGame.run(code, {}, String(startValue));
      if (response.error) {
        output.textContent = window.showPythonError(challengeEditor, response.error);
        countAttempts("راجع السطر الأحمر وتأكد أن قيمة شرط while تتغير داخل الحلقة.");
        return;
      }
      window.clearPythonError(challengeEditor);

      const probeValue = startValue === 2 ? 4 : 2;
      const probeResponse = await window.pythonGame.run(code, {}, String(probeValue));
      const actions = response.result.actions || [];
      const probeActions = probeResponse.error ? [] : (probeResponse.result.actions || []);
      const printed = (response.result.output || "").trim();
      const probePrinted = probeResponse.error ? "" : (probeResponse.result.output || "").trim();
      const hasInput = /\binput\s*\(/.test(code);
      const hasInt = /\bint\s*\(/.test(code);
      const hasWhile = /\bwhile\b/.test(code);
      const hasStabilize = /\bstabilize\s*\(/.test(code);
      const variable = safety.variable.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const decrements = new RegExp("(?:^|\\n)\\s*" + variable + "\\s*(?:-=\\s*1|=\\s*" + variable + "\\s*-\\s*1)").test(code);
      const actualCorrect = actions.length === startValue && actions.every(function (action) { return action === "stabilize"; });
      const probeCorrect = !probeResponse.error && probeActions.length === probeValue && probeActions.every(function (action) { return action === "stabilize"; });
      const outputsStable = printed.endsWith("Power stable") && probePrinted.endsWith("Power stable");

      if (hasInput && hasInt && hasWhile && hasStabilize && decrements && actualCorrect && probeCorrect && outputsStable) {
        attempts = 0;
        attemptsLabel.textContent = "اكتمل التحدي";
        output.textContent = printed;
        feedback.textContent = "رائع! الحلقة توقفت عند الصفر وتكيفت مع قيمة مختلفة.";
        warning.hidden = true;
        await animateMeter(meter, meterValue, startValue);
        stabilityStatus.textContent = "Power stable — وصل الاضطراب إلى صفر.";
        window.saveLevelCompletion(8, ["while", "stabilize"]);
        window.setTimeout(function () { showScene("level8-complete-scene"); }, 650);
        return;
      }

      output.textContent = printed || "لم يطبع البرنامج نتيجة.";
      if (!hasInput) countAttempts("استخدم input() لقراءة قيمة الاضطراب التي اخترتها.");
      else if (!hasInt) countAttempts("input() تعيد نصًا؛ استخدم int() لتحويله إلى عدد صحيح.");
      else if (!hasWhile) countAttempts("استخدم while لتكرار التثبيت ما دام الاضطراب أكبر من صفر.");
      else if (!hasStabilize) countAttempts("ضع stabilize() داخل جسم الحلقة حتى يتحرك المؤشر.");
      else if (!actualCorrect || !probeCorrect) countAttempts("تأكد أن الحلقة تنفذ stabilize() بعدد يساوي قيمة الاضطراب، حتى عند تغيير الرقم.");
      else countAttempts("أضف رسالة Power stable بعد انتهاء الحلقة وتأكد من إنقاص الاضطراب داخلها.");
    } catch (error) {
      output.textContent = "تعذر تشغيل الكود: " + error.message;
      countAttempts("تأكد من صحة الحلقة وأن شرطها يصل إلى حالة التوقف.");
    } finally {
      runButton.disabled = false;
    }
  });

  challengeEditor.on("change", function () {
    showInfiniteLoopWarning(challengeEditor.getValue());
  });
  challengeEditor.addKeyMap({
    "Ctrl-Enter": function () {
      if (!document.querySelector("#run-level8-code-button").disabled) document.querySelector("#run-level8-code-button").click();
    }
  });
})();