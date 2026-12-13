(function () {
  const workerUrl = new URL("./python-worker.js", document.currentScript.src);
  const pending = new Map();
  let worker = null;
  let readyPromise = null;
  let nextId = 1;

  function stopWorker(reason) {
    if (worker) worker.terminate();
    worker = null;
    readyPromise = null;
    pending.forEach(function (request) {
      clearTimeout(request.timer);
      request.resolve({ error: { name: "PythonError", message: reason, line: null } });
    });
    pending.clear();
  }

  function ensureWorker() {
    if (worker && readyPromise) return readyPromise;

    worker = new Worker(workerUrl, { type: "module" });
    const activeWorker = worker;
    readyPromise = new Promise(function (resolve, reject) {
      activeWorker.onmessage = function (event) {
        const data = event.data;
        if (data.type === "ready") {
          resolve();
          return;
        }
        if (data.type === "load-error") {
          const message = data.message || "تعذر تحميل مفسّر بايثون.";
          reject(new Error(message));
          stopWorker(message);
          return;
        }
        const request = pending.get(data.id);
        if (!request) return;
        clearTimeout(request.timer);
        pending.delete(data.id);
        request.resolve(data);
      };
      activeWorker.onerror = function (event) {
        const message = event.message || "تعذر تشغيل مفسّر بايثون.";
        reject(new Error(message));
        stopWorker(message);
      };
    });
    return readyPromise;
  }

  async function run(code, variables, inputValue) {
    try {
      await ensureWorker();
    } catch (error) {
      return { error: { name: "PythonError", message: error.message, line: null } };
    }

    const id = nextId++;
    return new Promise(function (resolve) {
      const timer = setTimeout(function () {
        if (worker) worker.terminate();
        worker = null;
        readyPromise = null;
        pending.delete(id);
        resolve({
          error: {
            name: "TimeoutError",
            message: "توقف التنفيذ لأنه استغرق وقتًا طويلًا. افحص الحلقة أو أعد المحاولة.",
            line: null
          }
        });
      }, 8000);
      pending.set(id, { resolve, timer });
      worker.postMessage({ id, code, variables: variables || {}, inputValue: inputValue == null ? null : String(inputValue) });
    });
  }

  window.pythonGame = { run: run };
})();
