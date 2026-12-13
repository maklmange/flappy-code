(function () {
  "use strict";

  const scenes = Array.from(document.querySelectorAll(".game > section"));
  const textarea = document.querySelector("#level10-code-input");
  const codeMirror = window.createPythonEditor ? window.createPythonEditor(textarea) : null;
  const editor = codeMirror || {
    getValue: function () { return textarea.value; },
    setValue: function (value) { textarea.value = value; },
    focus: function () { textarea.focus(); },
    replaceSelection: function (value) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      textarea.setRangeText(value, start, end, "end");
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
    }
  };

  const roundTitle = document.querySelector("#round-title");
  const progressLabel = document.querySelector("#round-progress-label");
  const roundName = document.querySelector("#round-name");
  const roundPrompt = document.querySelector("#round-prompt");
  const roundHint = document.querySelector("#round-hint");
  const roundToolbox = document.querySelector("#round-toolbox");
  const inputPanel = document.querySelector("#boss-input-panel");
  const inputField = document.querySelector("#boss-input-value");
  const inputStatus = document.querySelector("#boss-input-status");
  const stateControls = document.querySelector("#boss-state-controls");
  const selectedStateLabel = document.querySelector("#selected-boss-state");
  const runButton = document.querySelector("#run-round-code-button");
  const exampleButton = document.querySelector("#insert-round-example-button");
  const resetButton = document.querySelector("#reset-round-code-button");
  const feedback = document.querySelector("#boss-attempt-feedback");
  const output = document.querySelector("#boss-round-output");
  const healthBar = document.querySelector("#boss-health-bar");
  const healthFill = document.querySelector("#boss-health-fill");
  const healthLabel = document.querySelector("#boss-health-label");
  const livesLabel = document.querySelector("#lives-left-label");
  const defeatRoundName = document.querySelector("#defeat-round-name");
  const defeatReason = document.querySelector("#defeat-reason");
  const defeatSolution = document.querySelector("#defeat-round-solution");

  const rounds = [
    {
      name: "إعادة تشغيل سلاح الطاقة",
      prompt: "اقرأ مقدار الشحنة بـ input() وحوّله إلى عدد صحيح باستخدام int(). خزّنه في متغير، ثم ضاعف الشحنة وأضف إليها 1.5، واطبع الناتج. جرّبنا قيمة 3، ثم سنتأكد أن الحل يعمل أيضًا مع قيمة مختلفة.",
      hint: "تذكّر: input() تعيد نصًا، وint() تحوّله إلى عدد صحيح. العدد 1.5 عشري.",
      input: true,
      state: false,
      template: "tools-round-1",
      answer: "base_power = int(input())\nboost = 1.5\ntotal_power = base_power * 2 + boost\nprint(total_power)",
      validate: validatePower
    },
    {
      name: "اختيار الحركة المناسبة",
      prompt: "استخدم if وelif وelse لفحص boss_state: هاجم إذا كان exposed، دافع إذا كان charging، وأعد الشحن في أي حالة أخرى. سنختبر الحالات الثلاث.",
      hint: "حالة الزعيم موجودة مسبقًا باسم boss_state. استدعِ فعلًا واحدًا فقط في كل فرع.",
      input: false,
      state: true,
      template: "tools-round-2",
      answer: "if boss_state == \"exposed\":\n    attack()\nelif boss_state == \"charging\":\n    defend()\nelse:\n    recharge()",
      validate: validateBranches
    },
    {
      name: "إطلاق دفعة من الضربات",
      prompt: "اقرأ عدد الضربات، وحوّله إلى عدد صحيح، ثم استخدم for مع range() لاستدعاء attack() مرة لكل ضربة. سنختبر كودك عند عددين مختلفين.",
      hint: "اجعل عدد مرات التكرار تابعًا لقيمة الإدخال، لا لرقم ثابت داخل range().",
      input: true,
      state: false,
      template: "tools-round-3",
      answer: "shots = int(input())\nfor shot in range(shots):\n    attack()",
      validate: validateFor
    },
    {
      name: "كسر الدرع المتبقي",
      prompt: "يبدأ الدرع بثلاث وحدات. استخدم while shield > 0، وهاجم داخل الحلقة، ثم أنقص shield بمقدار واحد كي تتوقف الحلقة عندما يصل إلى الصفر.",
      hint: "قبل التشغيل، تأكد أن shield يتغير داخل while. الحلقة التي لا تغيّر شرطها قد لا تنتهي.",
      input: false,
      state: false,
      template: "tools-round-4",
      answer: "shield = 3\nwhile shield > 0:\n    attack()\n    shield -= 1",
      validate: validateWhile
    },
    {
      name: "خطة هجوم قابلة لإعادة الاستخدام",
      prompt: "عرّف الدالة strike_sector(sector, hits). اجعلها تنفذ attack() باستخدام for وrange(hits)، ثم استدعها للقطاع left بضربتين وللقطاع right بثلاث ضربات.",
      hint: "تعريف الدالة وحده لا يشغّلها؛ أضف استدعاءين بعد التعريف.",
      input: false,
      state: false,
      template: "tools-round-5",
      answer: "def strike_sector(sector, hits):\n    for hit in range(hits):\n        attack()\n\nstrike_sector(\"left\", 2)\nstrike_sector(\"right\", 3)",
      validate: validateFunction
    },
    {
      name: "الضربة النهائية",
      prompt: "اجمع المهارات كلها: اقرأ الشحنة وحوّلها، واحسب power، ثم عرّف final_strike(state, power, shots). إذا كان الزعيم مكشوفًا وقوة الهجوم 6 أو أكثر، نفّذ ضربتين بحلقة for. إذا كان يشحن فادفعه بـ defend()، وفي غير ذلك استخدم recharge(). استدعِ الدالة مع boss_state.",
      hint: "سنختبر exposed وcharging وhidden، ثم exposed بشحنة أقل. زر الحالة يغيّر الحالة التي يراها اللاعب أثناء التجربة.",
      input: true,
      state: true,
      template: "tools-round-6",
      answer: "power = int(input()) * 2\nshots = 2\ndef final_strike(state, power, shots):\n    if state == \"exposed\" and power >= 6:\n        for hit in range(shots):\n            attack()\n    elif state == \"charging\":\n        defend()\n    else:\n        recharge()\n\nfinal_strike(boss_state, power, shots)",
      validate: validateFinal
    }
  ];

  let currentRound = 0;
  let lives = 3;
  let roundMistakes = 0;
  let selectedBossState = "exposed";
  let isRunning = false;

  function showScene(sceneId) {
    scenes.forEach(function (scene) {
      scene.hidden = scene.id !== sceneId;
    });
    const scene = document.getElementById(sceneId);
    if (scene && window.refreshPythonEditors) {
      window.refreshPythonEditors(scene);
    }
  }

  function delay(milliseconds) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, milliseconds);
    });
  }

  function setEditorValue(value) {
    editor.setValue(value);
    if (codeMirror && window.clearPythonError) {
      window.clearPythonError(codeMirror);
    }
  }

  function attachToolButtons() {
    if (codeMirror && window.attachPythonTools) {
      window.attachPythonTools(codeMirror, "#round-toolbox .tool-button");
      return;
    }

    roundToolbox.querySelectorAll(".tool-button").forEach(function (button) {
      button.addEventListener("click", function () {
        const snippet = button.dataset.code || "";
        if (!snippet) return;
        editor.replaceSelection(snippet);
        editor.focus();
      });
    });
  }

  function setBossState(state) {
    selectedBossState = state;
    selectedStateLabel.textContent = "حالة الزعيم: " + state;
    stateControls.querySelectorAll(".boss-state-button").forEach(function (button) {
      const active = button.dataset.bossState === state;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function updateLives() {
    for (let index = 1; index <= 3; index += 1) {
      const life = document.querySelector("#life-" + index);
      const lost = index > lives;
      life.classList.toggle("lost", lost);
      life.setAttribute("aria-label", lost ? "فرصة مستخدمة" : "فرصة متبقية");
    }
    livesLabel.textContent = lives + " من 3";
  }

  function updateHealth(remaining) {
    const percent = (remaining / rounds.length) * 100;
    healthFill.style.width = percent + "%";
    healthBar.setAttribute("aria-valuenow", String(remaining));
    healthLabel.textContent = "درع الزعيم: " + remaining + " / " + rounds.length;
  }

  function renderRound() {
    const round = rounds[currentRound];
    roundTitle.textContent = "الجولة " + (currentRound + 1) + " من " + rounds.length;
    progressLabel.textContent = "التقدم: " + (currentRound + 1) + " من " + rounds.length;
    roundName.textContent = round.name;
    roundPrompt.textContent = round.prompt;
    roundHint.textContent = round.hint;
    roundMistakes = 0;
    exampleButton.hidden = true;
    inputPanel.hidden = !round.input;
    stateControls.hidden = !round.state;
    inputField.value = "3";
    inputStatus.textContent = round.input ? "القيمة الحالية: " + inputField.value : "";
    setBossState("exposed");

    const template = document.getElementById(round.template);
    roundToolbox.replaceChildren(template.content.cloneNode(true));
    attachToolButtons();
    setEditorValue("");
    feedback.textContent = "";
    output.textContent = "";
    runButton.disabled = false;

    const activeScene = document.querySelector("#final-boss-fight-scene");
    if (window.refreshPythonEditors) {
      window.refreshPythonEditors(activeScene);
    }
  }

  function getInputValue() {
    const value = Number(inputField.value);
    if (!Number.isInteger(value) || value < 1 || value > 6) {
      return null;
    }
    return value;
  }

  function sameActions(response, expected) {
    const actual = response && response.result && Array.isArray(response.result.actions)
      ? response.result.actions
      : [];
    return actual.length === expected.length && actual.every(function (action, index) {
      return action === expected[index];
    });
  }

  function repeatedAction(action, count) {
    return Array.from({ length: count }, function () { return action; });
  }

  function lastPrintedNumber(response) {
    const lines = String(response && response.result && response.result.output || "")
      .trim()
      .split(/\r?\n/);
    return Number(lines[lines.length - 1]);
  }

  function showRunResult(response) {
    const printed = String(response.result.output || "").trim();
    const actions = Array.isArray(response.result.actions) ? response.result.actions : [];
    const actionNames = {
      attack: "هجوم",
      defend: "دفاع",
      recharge: "إعادة شحن"
    };
    const actionLine = actions.length
      ? "\nالأفعال: " + actions.map(function (action) { return actionNames[action] || action; }).join("، ")
      : "";
    output.textContent = (printed || "اكتمل تشغيل الكود.") + actionLine;
  }

  function displayError(error) {
    if (codeMirror && window.showPythonError) {
      return window.showPythonError(codeMirror, error);
    }
    return (error.line ? "السطر " + error.line + ": " : "") +
      (error.name || "PythonError") + ": " + (error.message || "حدث خطأ أثناء تشغيل الكود.");
  }

  function isInterpreterUnavailable(error) {
    const message = String(error && error.message || "").toLowerCase();
    return /failed to fetch|networkerror|loadpyodide|تعذر تحميل مفسّر|تعذر تشغيل مفسّر/.test(message);
  }

  async function execute(code, state, inputValue) {
    const variables = state ? { boss_state: state } : {};
    return window.pythonGame.run(code, variables, inputValue == null ? null : String(inputValue));
  }

  function loseRound(message) {
    roundMistakes += 1;
    if (roundMistakes >= 2) exampleButton.hidden = false;
    lives = Math.max(0, lives - 1);
    updateLives();
    feedback.textContent = message + " (تبقّت " + lives + " من 3 فرص).";
    if (lives === 0) {
      showDefeat(message);
    }
  }

  function showDefeat(message) {
    const round = rounds[currentRound];
    defeatRoundName.textContent = "توقفت عند الجولة " + (currentRound + 1) + ": " + round.name;
    defeatReason.textContent = message;
    defeatSolution.textContent = round.answer;
    showScene("final-boss-defeat-scene");
  }

  function renderError(response) {
    const error = response.error || {};
    const message = displayError(error);
    output.textContent = message;
    if (isInterpreterUnavailable(error)) {
      feedback.textContent = "تعذر تحميل مفسّر بايثون. تحقق من اتصال الإنترنت ثم أعد تشغيل الكود؛ لم تُستهلك فرصة.";
      return;
    }
    loseRound("حدث خطأ في الكود. راجع السطر الموضح وحاول مرة أخرى.");
  }

  function hasNoUnexpectedWhile(code) {
    return !/\bwhile\b/.test(code);
  }

  function hasSafeShieldLoop(code) {
    const lines = code.split(/\r?\n/);
    let loopIndex = -1;
    let loopIndent = 0;

    for (let index = 0; index < lines.length; index += 1) {
      const match = lines[index].match(/^(\s*)while\s+shield\s*>\s*0\s*:/);
      if (match) {
        loopIndex = index;
        loopIndent = match[1].length;
        break;
      }
    }

    if (loopIndex < 0) return false;
    const body = [];
    for (let index = loopIndex + 1; index < lines.length; index += 1) {
      if (lines[index].trim() && lines[index].match(/^\s*/)[0].length <= loopIndent) break;
      body.push(lines[index]);
    }
    const bodyText = body.join("\n");
    const decrementsShield = /(?:^|\n)\s*shield\s*(?:-=\s*1|=\s*shield\s*-\s*1)\s*(?:#.*)?(?:\n|$)/.test(bodyText);
    const attacks = /\battack\s*\(\s*\)/.test(bodyText);
    return decrementsShield && attacks;
  }

  async function validatePower(code) {
    if (!/\binput\s*\(/.test(code) || !/\bint\s*\(\s*input\s*\(/.test(code)) {
      return { ok: false, message: "استخدم input() لقراءة الشحنة وint() لتحويلها إلى عدد صحيح." };
    }
    if (!/\d+\.\d+/.test(code) || !/\+/.test(code) || !/\*/.test(code) || !/\bprint\s*\(/.test(code)) {
      return { ok: false, message: "أضف عددًا عشريًا، واستخدم الجمع والضرب، ثم اطبع الناتج." };
    }
    if (!hasNoUnexpectedWhile(code)) {
      return { ok: false, message: "هذه الجولة تركز على الإدخال والحساب؛ احتفظ بـ while لجولة الدرع." };
    }

    const value = getInputValue();
    const probe = value === 3 ? 4 : 3;
    const actual = await execute(code, null, value);
    if (actual.error) return { error: actual.error };
    const alternate = await execute(code, null, probe);
    if (alternate.error) return { error: alternate.error };
    const actualExpected = value * 2 + 1.5;
    const alternateExpected = probe * 2 + 1.5;
    if (Math.abs(lastPrintedNumber(actual) - actualExpected) < 0.000001 &&
        Math.abs(lastPrintedNumber(alternate) - alternateExpected) < 0.000001) {
      return { ok: true, response: actual, message: "صحيح! استخدمت الإدخال والحساب، وظهر الناتج العشري المتوقع." };
    }
    return { ok: false, response: actual, message: "الناتج لا يطابق مضاعفة الشحنة ثم إضافة 1.5. افحص ترتيب العمليات والقيمة المطبوعة." };
  }

  async function validateBranches(code) {
    if (!/\bboss_state\b/.test(code) || !/\bif\b/.test(code) || !/\belif\b/.test(code) || !/\belse\s*:/.test(code)) {
      return { ok: false, message: "استخدم if وelif وelse لفحص boss_state." };
    }
    if (!hasNoUnexpectedWhile(code)) {
      return { ok: false, message: "أكمل فروع if أولًا؛ حلقة while مطلوبة في جولة الدرع." };
    }

    const expected = {
      exposed: ["attack"],
      charging: ["defend"],
      hidden: ["recharge"]
    };
    let selectedResponse = null;

    for (const state of ["exposed", "charging", "hidden"]) {
      const response = await execute(code, state, null);
      if (response.error) return { error: response.error };
      if (!sameActions(response, expected[state])) {
        return { ok: false, response: state === selectedBossState ? response : null,
          message: "راجع الفروع: exposed يهاجم، وcharging يدافع، وأي حالة أخرى تعيد الشحن." };
      }
      if (state === selectedBossState) selectedResponse = response;
    }
    return { ok: true, response: selectedResponse, message: "أحسنت! اختار الكود الفعل المناسب لكل حالة من حالات الزعيم." };
  }

  async function validateFor(code) {
    if (!/\binput\s*\(/.test(code) || !/\bint\s*\(\s*input\s*\(/.test(code) ||
        !/\bfor\b/.test(code) || !/\brange\s*\(/.test(code) || !/\battack\s*\(/.test(code)) {
      return { ok: false, message: "اقرأ عدد الضربات، حوّله بـ int()، وكرّر attack() باستخدام for وrange()." };
    }
    if (!hasNoUnexpectedWhile(code)) {
      return { ok: false, message: "استخدم for في هذه الجولة؛ سنستخدم while في جولة الدرع التالية." };
    }

    const value = getInputValue();
    const probe = value === 2 ? 4 : 2;
    const actual = await execute(code, null, value);
    if (actual.error) return { error: actual.error };
    const alternate = await execute(code, null, probe);
    if (alternate.error) return { error: alternate.error };
    if (sameActions(actual, repeatedAction("attack", value)) &&
        sameActions(alternate, repeatedAction("attack", probe))) {
      return { ok: true, response: actual, message: "ممتاز! عدد الضربات تغيّر تلقائيًا مع قيمة الإدخال." };
    }
    return { ok: false, response: actual, message: "يجب أن ينفذ attack() مرة لكل قيمة أدخلتها، لا عددًا ثابتًا من المرات." };
  }

  async function validateWhile(code) {
    if (!/\bshield\s*=\s*3\b/.test(code) || !/\bwhile\s+shield\s*>\s*0\s*:/.test(code) ||
        !hasSafeShieldLoop(code)) {
      return { ok: false, message: "عرّف shield بقيمة 3، ثم أنقصه داخل while بعد كل هجوم كي تنتهي الحلقة." };
    }
    if (/\bfor\b/.test(code)) {
      return { ok: false, message: "هذه الجولة تتدرّب على while؛ اترك for لجولة خطة الهجوم." };
    }
    const response = await execute(code, null, null);
    if (response.error) return { error: response.error };
    if (sameActions(response, repeatedAction("attack", 3))) {
      return { ok: true, response: response, message: "انكسر الدرع! توقفت while عندما وصل shield إلى الصفر." };
    }
    return { ok: false, response: response, message: "تأكد من تنفيذ ثلاث ضربات، وإنقاص shield مرة بعد كل ضربة." };
  }

  async function validateFunction(code) {
    if (!/def\s+strike_sector\s*\(\s*sector\s*,\s*hits\s*\)\s*:/.test(code) ||
        !/\bfor\b/.test(code) || !/\brange\s*\(\s*hits\s*\)/.test(code) ||
        !/\battack\s*\(/.test(code)) {
      return { ok: false, message: "عرّف strike_sector(sector, hits) واجعل for تستخدم range(hits) لتنفيذ الهجوم." };
    }
    if (/\bwhile\b/.test(code)) {
      return { ok: false, message: "استخدم for داخل الدالة في هذه الجولة." };
    }
    const leftCall = /strike_sector\s*\(\s*["']left["']\s*,\s*2\s*\)/.test(code.replace(/def\s+strike_sector\s*\([^)]*\)\s*:/, ""));
    const rightCall = /strike_sector\s*\(\s*["']right["']\s*,\s*3\s*\)/.test(code.replace(/def\s+strike_sector\s*\([^)]*\)\s*:/, ""));
    if (!leftCall || !rightCall) {
      return { ok: false, message: "بعد تعريف الدالة، استدعها للقطاع left بضربتين وللقطاع right بثلاث." };
    }

    const response = await execute(code, null, null);
    if (response.error) return { error: response.error };
    if (sameActions(response, repeatedAction("attack", 5))) {
      return { ok: true, response: response, message: "رائع! استخدمت الدالة نفسها لتنفيذ خطة الهجوم في قطاعين." };
    }
    return { ok: false, response: response, message: "تأكد أن استدعاءي الدالة ينفذان خمس ضربات بالمجموع." };
  }

  async function validateFinal(code) {
    const functionDefinition = /def\s+final_strike\s*\(\s*state\s*,\s*power\s*,\s*shots\s*\)\s*:/.test(code);
    const hasInputAndMath = /\bpower\s*=\s*int\s*\(\s*input\s*\(\s*\)\s*\)\s*\*\s*2/.test(code);
    const hasBranches = /\bif\b/.test(code) && /\belif\b/.test(code) && /\belse\s*:/.test(code);
    const hasLoop = /\bfor\b/.test(code) && /\brange\s*\(\s*shots\s*\)/.test(code);
    const hasCall = /(?:^|\n)\s*final_strike\s*\(\s*boss_state\s*,\s*power\s*,\s*shots\s*\)\s*(?:#.*)?(?:\n|$)/.test(code);
    if (!functionDefinition || !hasInputAndMath || !hasBranches || !hasLoop ||
        !hasCall || !/\battack\s*\(/.test(code) || !/\bdefend\s*\(/.test(code) || !/\brecharge\s*\(/.test(code)) {
      return { ok: false, message: "راجع الضربة النهائية: input وint والحساب، الدالة بمعاملاتها، فروع الحالات الثلاث، حلقة الهجوم، ثم استدعاء الدالة." };
    }
    if (/\bwhile\b/.test(code)) {
      return { ok: false, message: "استخدم المهارات المطلوبة في خطة الضربة النهائية، ولا تضف حلقة while." };
    }

    const value = getInputValue();
    const tests = [
      { state: "exposed", input: 3, actions: repeatedAction("attack", 2) },
      { state: "charging", input: 3, actions: ["defend"] },
      { state: "hidden", input: 3, actions: ["recharge"] },
      { state: "exposed", input: 2, actions: ["recharge"] },
      {
        state: selectedBossState,
        input: value,
        actions: selectedBossState === "exposed" && value >= 3
          ? repeatedAction("attack", 2)
          : selectedBossState === "charging" ? ["defend"] : ["recharge"]
      }
    ];
    let selectedResponse = null;

    for (const test of tests) {
      const response = await execute(code, test.state, test.input);
      if (response.error) return { error: response.error };
      if (!sameActions(response, test.actions)) {
        return { ok: false, response: test.state === selectedBossState ? response : null,
          message: "لم تطابق الأفعال كل الحالات. عند exposed تحتاج الشحنة 6 للهجوم؛ charging يدافع، وhidden يعيد الشحن." };
      }
      if (test.state === selectedBossState && test.input === value) selectedResponse = response;
    }
    return { ok: true, response: selectedResponse, message: "نجحت الضربة النهائية! جمعت الحساب والدالة والشروط والحلقة." };
  }

  function showVictory() {
    document.querySelector("#final-boss-visual").classList.add("defeated");
    window.saveLevelCompletion(10, ["input", "int", "if", "elif", "else", "for", "while", "range", "def", "parameters", "arithmetic"]);
    showScene("final-boss-victory-scene");
  }

  async function runCurrentRound() {
    if (isRunning) return;
    if (!window.pythonGame || typeof window.pythonGame.run !== "function") {
      feedback.textContent = "مفسّر بايثون غير جاهز. أعد تحميل الصفحة وحاول مرة أخرى.";
      return;
    }

    const round = rounds[currentRound];
    const inputValue = round.input ? getInputValue() : null;
    if (round.input && inputValue == null) {
      feedback.textContent = "أدخل عددًا صحيحًا من 1 إلى 6.";
      inputField.focus();
      return;
    }

    isRunning = true;
    runButton.disabled = true;
    feedback.textContent = "بايت يفحص الخطة ويختبرها...";
    output.textContent = "يجري تشغيل الكود...";

    try {
      const result = await round.validate(editor.getValue());
      if (result.error) {
        renderError({ error: result.error });
        return;
      }
      if (!result.ok) {
        if (result.response) showRunResult(result.response);
        loseRound(result.message);
        return;
      }

      if (result.response) showRunResult(result.response);
      feedback.textContent = result.message;
      const visual = document.querySelector("#final-boss-visual");
      visual.classList.remove("hit");
      void visual.offsetWidth;
      visual.classList.add("hit");
      const layer = document.querySelector("#shield-layer-" + (currentRound + 1));
      layer.classList.remove("active");
      layer.classList.add("broken");
      updateHealth(rounds.length - currentRound - 1);

      await delay(850);
      currentRound += 1;
      if (currentRound >= rounds.length) {
        showVictory();
      } else {
        renderRound();
      }
    } catch (error) {
      output.textContent = "تعذر تشغيل الكود: " + error.message;
      loseRound("حدث عطل أثناء تنفيذ الجولة. حاول مراجعة الكود.");
    } finally {
      isRunning = false;
      runButton.disabled = false;
    }
  }

  function resetGame(showFight) {
    currentRound = 0;
    lives = 3;
    isRunning = false;
    updateLives();
    updateHealth(rounds.length);
    document.querySelector("#final-boss-visual").classList.remove("defeated", "hit");
    document.querySelectorAll(".shield-layer").forEach(function (layer) {
      layer.classList.remove("broken", "destroyed");
      layer.classList.add("active");
    });
    renderRound();
    if (showFight) showScene("final-boss-fight-scene");
  }

  document.querySelector("#start-final-boss-button").addEventListener("click", function () {
    resetGame(true);
  });

  runButton.addEventListener("click", runCurrentRound);
  exampleButton.addEventListener("click", function () {
    setEditorValue(rounds[currentRound].answer);
    roundHint.textContent = "أدرجت مثالًا كاملًا لهذه الجولة. اقرأه وعدّل عليه ثم شغّله عندما تكون مستعدًا.";
    editor.focus();
  });
  resetButton.addEventListener("click", function () {
    setEditorValue("");
    feedback.textContent = "";
    output.textContent = "";
    editor.focus();
  });

  inputField.addEventListener("input", function () {
    inputStatus.textContent = "القيمة الحالية: " + inputField.value;
  });

  stateControls.querySelectorAll(".boss-state-button").forEach(function (button) {
    button.addEventListener("click", function () {
      setBossState(button.dataset.bossState);
    });
  });

  document.querySelector("#retry-final-boss-button").addEventListener("click", function () {
    resetGame(true);
  });
  document.querySelector("#replay-final-boss-button").addEventListener("click", function () {
    resetGame(true);
  });

  if (codeMirror && codeMirror.addKeyMap) {
    codeMirror.addKeyMap({
      "Ctrl-Enter": function () {
        if (!runButton.disabled) runButton.click();
      }
    });
  }

  updateLives();
  updateHealth(rounds.length);
})();



