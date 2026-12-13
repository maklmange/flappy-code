(function () {
  const textarea = document.querySelector("#python-code-input");
  const runButton = document.querySelector("#run-code-button");
  const terminal = document.querySelector("#terminal-output");
  const editor = window.createPythonEditor(textarea);

  if (!editor || !window.pythonGame) {
    runButton.disabled = true;
    terminal.textContent = "تعذر تحميل المحرر أو مفسّر بايثون. تحقق من اتصال الإنترنت ثم أعد تحميل الصفحة.";
    return;
  }

  runButton.addEventListener("click", async function () {
    runButton.disabled = true;
    terminal.textContent = "يجري تحميل مفسّر بايثون أو تشغيل الكود...";
    try {
      const response = await window.pythonGame.run(editor.getValue());

      if (response.error) {
        terminal.textContent = window.showPythonError(editor, response.error);
        return;
      }

      window.clearPythonError(editor);
      const result = response.result;
      const output = (result.output || "").replace(/\n$/, "");
      const actions = result.actions || [];
      const lines = [];

      if (output) lines.push(output);
      if (actions.length) {
        lines.push("أوامر اللعبة: " + actions.join("، "));
      }

      terminal.textContent = lines.length
        ? lines.join("\n")
        : "تم تشغيل الكود بنجاح، لكنه لم يطبع أي نتيجة.";
    } catch (error) {
      terminal.textContent = "تعذر تشغيل الكود: " + error.message;
    } finally {
      runButton.disabled = false;
    }
  });

  editor.addKeyMap({
    "Ctrl-Enter": function () {
      if (!runButton.disabled) runButton.click();
    }
  });
})();

