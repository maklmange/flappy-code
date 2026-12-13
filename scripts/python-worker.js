import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v0.28.3/full/pyodide.mjs";

const pyodidePromise = loadPyodide({
  indexURL: "https://cdn.jsdelivr.net/pyodide/v0.28.3/full/"
});

const runnerSource = [
  'import contextlib',
  'import io',
  'import json',
  '',
  'def __flappy_code_run(source, inputs_json, input_value):',
  '    inputs = json.loads(inputs_json)',
  '    actions = []',
  '',
  '    def make_action(name):',
  '        def action():',
  '            actions.append(name)',
  '            return name',
  '        return action',
  '',
  '    namespace = {"__builtins__": __builtins__}',
  '    namespace.update(inputs)',
  '    if input_value is not None:',
  '        def game_input(prompt=""):',
  '            if prompt:',
  '                print(prompt, end="")',
  '            return str(input_value)',
  '        namespace["input"] = game_input',
  '    for name in ("open_gate", "jump", "cross_carefully", "recharge", "stabilize", "attack", "defend"):',
  '        namespace[name] = make_action(name)',
  '',
  '    output = io.StringIO()',
  '    with contextlib.redirect_stdout(output):',
  '        exec(compile(source, "player.py", "exec"), namespace, namespace)',
  '',
  '    watched = ("world", "signal", "message", "power", "energy", "boss_state")',
  '    values = {name: namespace[name] for name in watched if name in namespace}',
  '    return json.dumps({"output": output.getvalue(), "actions": actions, "values": values}, default=str)',
  '__flappy_code_run'
].join("\n");

const gameRunnerPromise = pyodidePromise.then((pyodide) => pyodide.runPython(runnerSource));

self.postMessage({ type: "loading" });

gameRunnerPromise.then(() => {
  self.postMessage({ type: "ready" });
}).catch((error) => {
  self.postMessage({ type: "load-error", message: String(error) });
});

self.onmessage = async (event) => {
  const { id, code, variables, inputValue } = event.data;
  try {
    const gameRunner = await gameRunnerPromise;
    const result = gameRunner(code, JSON.stringify(variables || {}), inputValue == null ? null : String(inputValue));
    self.postMessage({ id, result: JSON.parse(result) });
  } catch (error) {
    const rawMessage = String(error);
    const lineMatch = rawMessage.match(/player\.py["']?, line (\d+)/);
    const errorMatches = Array.from(rawMessage.matchAll(/([A-Za-z][A-Za-z0-9]*Error):\s*([^\n]+)/g));
    const detail = errorMatches.length
      ? errorMatches[errorMatches.length - 1]
      : null;

    self.postMessage({
      id,
      error: {
        name: detail ? detail[1] : "PythonError",
        message: detail ? detail[2].trim() : rawMessage.trim(),
        line: lineMatch ? Number(lineMatch[1]) : null
      }
    });
  }
};
