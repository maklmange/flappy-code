(function () {
  const scenes = Array.from(document.querySelectorAll(".game > section"));
  const demoEditor = window.createPythonEditor(document.querySelector("#function-demo-input"));
  const editor = window.createPythonEditor(document.querySelector("#level9-code-input"));
  const demoOutput = document.querySelector("#function-demo-output");
  const demoHint = document.querySelector("#function-demo-hint");
  const runDemoButton = document.querySelector("#run-function-demo-button");
  const runButton = document.querySelector("#run-level9-code-button");
  const feedback = document.querySelector("#level9-feedback");
  const output = document.querySelector("#level9-output");
  const attemptsLabel = document.querySelector("#level9-attempt-count");
  const solutionBox = document.querySelector("#level9-solution-box");
  const solutionCode = document.querySelector("#level9-solution-code");
  const useSolutionButton = document.querySelector("#use-level9-solution-button");
  const answer = 'def stabilize_sector(sector, instability):\n    print("Stabilizing", sector)\n    while instability > 0:\n        stabilize()\n        instability -= 1\n    print(sector, "stable")\n\nstabilize_sector("north", 2)\nstabilize_sector("east", 3)\nstabilize_sector("south", 1)';
  let attempts = 0;

  const sectorData = [
    { name: "north", start: 2, card: document.querySelector("#sector-north-card"), value: document.querySelector("#north-instability"), status: document.querySelector("#north-status") },
    { name: "east", start: 3, card: document.querySelector("#sector-east-card"), value: document.querySelector("#east-instability"), status: document.querySelector("#east-status") },
    { name: "south", start: 1, card: document.querySelector("#sector-south-card"), value: document.querySelector("#south-instability"), status: document.querySelector("#south-status") }
  ];

  function showScene(sceneId) {
    scenes.forEach(function (scene) { scene.hidden = scene.id !== sceneId; });
    const scene = document.getElementById(sceneId);
    if (scene && window.refreshPythonEditors) window.refreshPythonEditors(scene);
  }

  function resetSectors() {
    sectorData.forEach(function (sector) {
      sector.card.classList.remove("sector-stabilizing", "sector-stable");
      sector.card.classList.add("sector-unstable");
      sector.value.textContent = String(sector.start);
      sector.status.textContent = "بانتظار التثبيت";
    });
  }

  function wait(milliseconds) {
    return new Promise(function (resolve) { window.setTimeout(resolve, milliseconds); });
  }

  function inspectFunctionLoop(code) {
    const lines = code.split(/\r?\n/);
    let functionIndex = -1;
    let functionIndent = 0;
    for (let index = 0; index < lines.length; index += 1) {
      const match = lines[index].match(/^(\s*)def\s+stabilize_sector\s*\(/);
      if (match) {
        functionIndex = index;
        functionIndent = match[1].length;
        break;
      }
    }
    if (functionIndex < 0) return { foundFunction: false, foundLoop: false, hasProgress: false, hasAction: false };

    const functionBody = [];
    for (let index = functionIndex + 1; index < lines.length; index += 1) {
      if (lines[index].trim() && lines[index].match(/^\s*/)[0].length <= functionIndent) break;
      functionBody.push(lines[index]);
    }

    const loopIndex = functionBody.findIndex(function (line) {
      return /^\s+while\s+instability\s*>\s*0\s*:/.test(line);
    });
    if (loopIndex < 0) return { foundFunction: true, foundLoop: false, hasProgress: false, hasAction: false };

    const loopIndent = functionBody[loopIndex].match(/^\s*/)[0].length;
    const loopBody = [];
    for (let index = loopIndex + 1; index < functionBody.length; index += 1) {
      if (functionBody[index].trim() && functionBody[index].match(/^\s*/)[0].length <= loopIndent) break;
      loopBody.push(functionBody[index]);
    }
    const loopText = loopBody.join("\n");
    return {
      foundFunction: true,
      foundLoop: true,
      hasProgress: /(?:^|\n)\s*instability\s*(?:-=\s*1|=\s*instability\s*-\s*1)\s*(?:#.*)?(?:\n|$)/.test(loopText),
      hasAction: /\bstabilize\s*\(/.test(loopText)
    };
  }

  function setSectorWorking(sector) {
    sector.card.classList.remove("sector-unstable", "sector-stable");
    sector.card.classList.add("sector-stabilizing");
    sector.status.textContent = "جارٍ التثبيت";
  }

  async function animateSector(sector) {
    setSectorWorking(sector);
    for (let value = sector.start; value > 0; value -= 1) {
      sector.value.textContent = String(value);
      await wait(380);
      sector.value.textContent = String(value - 1);
    }
    sector.card.classList.remove("sector-stabilizing", "sector-unstable");
    sector.card.classList.add("sector-stable");
    sector.status.textContent = "مستقر";
    await wait(250);
  }

  function countMistake(message) {
    attempts += 1;
    attemptsLabel.textContent = "المحاولات: " + attempts + " من 3";
    window.showPythonMistake({
      editor: editor,
      answer: answer,
      attempts: attempts,
      limit: 3,
      feedback: feedback,
      solutionBox: solutionBox,
      solutionCode: solutionCode,
      useSolutionButton: useSolutionButton,
      message: message
    });
  }

  document.querySelector("#start-level9-button").addEventListener("click", function () {
    showScene("function-lesson-scene");
  });
  document.querySelector("#continue-to-function-demo-button").addEventListener("click", function () {
    showScene("function-demo-scene");
  });

  document.querySelector("#insert-function-call-button").addEventListener("click", function () {
    const code = demoEditor.getValue().trimEnd();
    if (!/^[ \t]*greet_byte\s*\(\s*\)[ \t]*(?:#.*)?$/m.test(code)) demoEditor.setValue(code + "\n\ngreet_byte()");
    demoEditor.focus();
  });

  runDemoButton.addEventListener("click", async function () {
    runDemoButton.disabled = true;
    demoHint.textContent = "يجري تشغيل الكود...";
    try {
      const code = demoEditor.getValue();
      const response = await window.pythonGame.run(code);
      if (response.error) {
        demoOutput.textContent = window.showPythonError(demoEditor, response.error);
        demoHint.textContent = "راجع تعريف الدالة والإزاحة ثم حاول مرة أخرى.";
        return;
      }
      window.clearPythonError(demoEditor);
      const printed = (response.result.output || "").trim();
      demoOutput.textContent = printed || "";
      const defines = /\bdef\s+greet_byte\s*\(\s*\)\s*:/.test(code);
      const calls = /(?:^|\n)\s*greet_byte\s*\(\s*\)\s*(?:#.*)?(?:\n|$)/.test(code);
      if (defines && !calls) {
        demoHint.textContent = "عرّفت الدالة بنجاح، لكنها لم تُستدعَ بعد! أضف سطر greet_byte() لتعمل.";
        return;
      }
      if (defines && calls && printed.includes("Hello, Byte!")) {
        demoHint.textContent = "صحيح! التعريف حفظ الأوامر، والاستدعاء شغّلها.";
        document.querySelector("#continue-to-parameters-button").hidden = false;
        return;
      }
      demoHint.textContent = "عرّف greet_byte ثم أضف استدعاء greet_byte() في سطر مستقل.";
    } catch (error) {
      demoOutput.textContent = "تعذر تشغيل التجربة: " + error.message;
      demoHint.textContent = "تحقق من اتصال مفسّر بايثون.";
    } finally {
      runDemoButton.disabled = false;
    }
  });

  document.querySelector("#continue-to-parameters-button").addEventListener("click", function () {
    showScene("parameters-lesson-scene");
  });
  document.querySelector("#continue-to-sector-challenge-button").addEventListener("click", function () {
    resetSectors();
    showScene("sector-challenge-scene");
  });

  window.attachPythonTools(editor, "#sector-challenge-scene .tool-button");
  document.querySelector("#insert-level9-example-button").addEventListener("click", function () {
    editor.setValue(answer);
    editor.focus();
  });
  document.querySelector("#reset-level9-code-button").addEventListener("click", function () {
    editor.setValue("");
    output.textContent = "";
    feedback.textContent = "";
    attempts = 0;
    attemptsLabel.textContent = "المحاولات: 0 من 3";
    solutionBox.hidden = true;
    useSolutionButton.hidden = true;
    resetSectors();
    window.clearPythonError(editor);
    editor.focus();
  });
  useSolutionButton.addEventListener("click", function () {
    editor.setValue(answer);
    editor.focus();
    useSolutionButton.hidden = true;
  });

  document.querySelector("#run-level9-code-button").addEventListener("click", async function () {
    const code = editor.getValue();
    const hasCall = /stabilize_sector\s*\(/.test(code.replace(/def\s+stabilize_sector\s*\([^)]*\)\s*:/, ""));
    if (!hasCall) {
      feedback.textContent = "عرّفت الدالة، لكن لم تستدعها. أضف استدعاءات للقطاعات بعد تعريفها.";
      countMistake("الدالة لا تعمل بمجرد تعريفها؛ استدعها لكل قطاع.");
      return;
    }

    const progress = inspectFunctionLoop(code);
    if (/\bwhile\b/.test(code) && !progress.hasProgress) {
      feedback.textContent = "لن أشغّل الحلقة قبل إضافة instability -= 1 داخل جسم while حتى لا تستمر إلى ما لا نهاية.";
      return;
    }

    const runButton = document.querySelector("#run-level9-code-button");
    runButton.disabled = true;
    resetSectors();
    feedback.textContent = "يفحص بايت تعريف الخطة واستدعاءها لكل قطاع...";
    output.textContent = "يجري تشغيل الكود...";
    try {
      const response = await window.pythonGame.run(code);
      if (response.error) {
        output.textContent = window.showPythonError(editor, response.error);
        countMistake("راجع السطر الأحمر، وتأكد أن while داخل الدالة وأن جسمها مزاح بمسافة إضافية.");
        return;
      }
      window.clearPythonError(editor);
      const printed = (response.result.output || "").trim();
      const actions = Array.isArray(response.result.actions) ? response.result.actions : [];
      const definesCorrectFunction = /\bdef\s+stabilize_sector\s*\(\s*sector\s*,\s*instability\s*\)\s*:/.test(code);
      const callsNorth = /stabilize_sector\s*\(\s*["']north["']\s*,\s*2\s*\)/.test(code);
      const callsEast = /stabilize_sector\s*\(\s*["']east["']\s*,\s*3\s*\)/.test(code);
      const callsSouth = /stabilize_sector\s*\(\s*["']south["']\s*,\s*1\s*\)/.test(code);
      const hasNestedLoop = progress.foundFunction && progress.foundLoop && progress.hasProgress && progress.hasAction;
      const correctActions = actions.length === 6 && actions.every(function (action) { return action === "stabilize"; });
      const hasFunctionCall = callsNorth && callsEast && callsSouth;

      if (definesCorrectFunction && hasNestedLoop && hasFunctionCall && correctActions) {
        output.textContent = printed || "تم تثبيت القطاعات الثلاثة.";
        feedback.textContent = "رائع! عرّفت خطة واحدة، ثم مررت لها أسماء القطاعات ومستويات اضطرابها.";
        for (const sector of sectorData) await animateSector(sector);
        attempts = 0;
        attemptsLabel.textContent = "اكتمل التحدي";
        window.saveLevelCompletion(9, ["def", "function", "parameters"]);
        window.setTimeout(function () { showScene("level9-complete-scene"); }, 600);
        return;
      }

      output.textContent = printed || "لم يظهر ناتج؛ راقب عدد مرات stabilize().";
      if (!definesCorrectFunction) countMistake("عرّف الدالة بالاسم stabilize_sector واستقبل معاملين: القطاع ومستوى الاضطراب.");
      else if (!hasNestedLoop) countMistake("ضع while داخل جسم الدالة، وأنقص instability داخل الحلقة بعد كل stabilize().");
      else if (!hasFunctionCall) countMistake("استدعِ الدالة للقطاعات north وeast وsouth بالقيم 2 و3 و1.");
      else countMistake("تأكد أن الحلقة تستدعي stabilize() مرة لكل درجة اضطراب.");
    } catch (error) {
      output.textContent = "تعذر تشغيل الكود: " + error.message;
      countMistake("تأكد من صحة تعريف الدالة والإزاحة داخل while.");
    } finally {
      runButton.disabled = false;
    }
  });

  editor.addKeyMap({
    "Ctrl-Enter": function () {
      if (!document.querySelector("#run-level9-code-button").disabled) document.querySelector("#run-level9-code-button").click();
    }
  });
})();