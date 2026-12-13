(function () {
  const editors = new Map();
  const toolSnippets = {
    print: "print()",
    variable: 'name = "value"',
    if: "\nif condition:\n    ",
    elif: "\nelif condition:\n    ",
    else: "\nelse:\n    ",
    "open-gate": "open_gate()",
    jump: "jump()",
    cross: "cross_carefully()",
    recharge: "recharge()",
    attack: "attack()",
    defend: "defend()"
  };

  function clearError(editor) {
    if (editor.pythonErrorLine == null) return;
    editor.removeLineClass(editor.pythonErrorLine, "background", "python-error-line");
    editor.setGutterMarker(editor.pythonErrorLine, "CodeMirror-linenumbers", null);
    editor.pythonErrorLine = null;
  }

  function createEditor(textarea) {
    if (!textarea || !window.CodeMirror) return null;
    const editor = window.CodeMirror.fromTextArea(textarea, {
      mode: "python",
      lineNumbers: true,
      lineWrapping: false,
      indentUnit: 4,
      tabSize: 4,
      indentWithTabs: false,
      inputStyle: "contenteditable",
      viewportMargin: 8,
      extraKeys: {
        Tab: function (cm) { cm.replaceSelection("    ", "end"); },
        "Shift-Tab": "indentLess"
      }
    });
    editor.pythonErrorLine = null;
    editor.on("change", function () { clearError(editor); });
    editors.set(textarea, editor);
    return editor;
  }

  function markError(editor, line) {
    clearError(editor);
    if (!Number.isInteger(line) || line < 1) return;
    const index = Math.min(line - 1, editor.lineCount() - 1);
    editor.pythonErrorLine = index;
    editor.addLineClass(index, "background", "python-error-line");
    const marker = document.createElement("span");
    marker.className = "python-error-marker";
    marker.textContent = "●";
    editor.setGutterMarker(index, "CodeMirror-linenumbers", marker);
    editor.scrollIntoView({ line: index, ch: 0 }, 80);
  }

  function attachTools(editor, selector) {
    if (!editor) return;
    document.querySelectorAll(selector).forEach(function (button) {
      button.addEventListener("click", function () {
        const tool = button.dataset.tool;
        let snippet = button.dataset.code || toolSnippets[tool];
        if (!snippet) return;

        const cursor = editor.getCursor();
        const lineBefore = editor.getLine(cursor.line).slice(0, cursor.ch);
        const isAction = ["open-gate", "jump", "cross", "recharge", "attack", "defend"].includes(tool);
        if (isAction && /:\s*$/.test(lineBefore) && !/ {4}$/.test(lineBefore)) {
          snippet = "    " + snippet;
        }

        editor.replaceSelection(snippet, "end");
        if (snippet === "print()") {
          const after = editor.getCursor();
          editor.setCursor({ line: after.line, ch: after.ch - 1 });
        }
        editor.focus();
      });
    });
  }

  function revealSolution(editor, answer, box, code, button) {
    code.textContent = answer;
    box.hidden = false;
    button.hidden = false;
    button.onclick = function () {
      editor.setValue(answer);
      editor.focus();
      button.hidden = true;
    };
  }

  function showMistake(options) {
    const attempts = Number(options.attempts) || 1;
    const limit = Number(options.limit) || 3;
    const baseMessage = options.message || "لم تنجح المحاولة. افحص الكود وحاول مرة أخرى.";
    if (attempts >= limit) {
      options.feedback.textContent = baseMessage + " إليك الحل الصحيح؛ يمكنك وضعه في المحرر ثم تشغيله.";
      revealSolution(
        options.editor,
        options.answer,
        options.solutionBox,
        options.solutionCode,
        options.useSolutionButton
      );
      return;
    }
    options.feedback.textContent = baseMessage + " (المحاولة " + attempts + " من " + limit + ").";
  }

  function refreshVisibleEditors(container) {
    requestAnimationFrame(function () {
      editors.forEach(function (editor, textarea) {
        if (!container || container.contains(textarea)) editor.refresh();
      });
    });
  }

  function showPythonError(editor, error) {
    if (error && error.line) markError(editor, error.line);
    const name = (error && error.name) || "PythonError";
    const message = (error && error.message) || "حدث خطأ أثناء تشغيل بايثون.";
    return (error && error.line ? "السطر " + error.line + ": " : "") + name + ": " + message;
  }

  function saveLevelCompletion(levelNumber, tools) {
    try {
      const saved = JSON.parse(localStorage.getItem("flappyCodeProgress") || "{}");
      const progress = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
      progress["level" + levelNumber + "Complete"] = true;
      progress.unlockedLevel = Math.max(Number(progress.unlockedLevel) || 1, levelNumber + 1);
      const knownTools = Array.isArray(progress.unlockedTools) ? progress.unlockedTools : [];
      progress.unlockedTools = Array.from(new Set(knownTools.concat(tools || [])));
      localStorage.setItem("flappyCodeProgress", JSON.stringify(progress));
    } catch (error) {
      console.error("تعذر حفظ التقدم:", error);
    }
  }

  window.createPythonEditor = createEditor;
  window.attachPythonTools = attachTools;
  window.revealPythonSolution = revealSolution;
  window.showPythonMistake = showMistake;
  window.refreshPythonEditors = refreshVisibleEditors;
  window.showPythonError = showPythonError;
  window.clearPythonError = clearError;
  function saveUnlockedTools(tools) {
    try {
      const raw = JSON.parse(localStorage.getItem("flappyCodeProgress") || "{}");
      const progress = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
      const knownTools = Array.isArray(progress.unlockedTools) ? progress.unlockedTools : [];
      progress.unlockedTools = Array.from(new Set(knownTools.concat(tools || [])));
      localStorage.setItem("flappyCodeProgress", JSON.stringify(progress));
    } catch (error) { console.error("تعذر حفظ الأدوات:", error); }
  }
  window.saveUnlockedTools = saveUnlockedTools;
  window.saveLevelCompletion = saveLevelCompletion;
})();

