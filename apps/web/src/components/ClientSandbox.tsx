'use client';

import React, { useRef, useState } from 'react';
import { Play, ShieldCheck, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { CodeLanguage } from '@steamverse/shared';
import { AlgorithmTestCase } from '@steamverse/core-engine';

export interface SandboxRunSummary {
  logs: string[];
  error?: string;
  timedOut: boolean;
  durationMs: number;
  testResults: Array<{ id: string; titleVi: string; passed: boolean; hint: string }>;
}

interface ClientSandboxProps {
  code: string;
  language: CodeLanguage;
  testCases: AlgorithmTestCase[];
  onRunComplete?: (summary: SandboxRunSummary) => void;
}

/**
 * Lightweight, safe Python-to-JS subset transpiler for instant browser execution of
 * beginner/intermediate lessons inside the null-origin sandboxed iframe (zero eval on main thread).
 */
function buildExecutableJsFromPython(pyCode: string): string {
  const lines = pyCode.split('\n');
  const out: string[] = [];
  const indentStack = [0];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const indent = rawLine.length - rawLine.trimStart().length;

    while (indent < indentStack[indentStack.length - 1]) {
      indentStack.pop();
      out.push('}');
    }

    let line = trimmed
      .replace(/\bTrue\b/g, 'true')
      .replace(/\bFalse\b/g, 'false')
      .replace(/\bNone\b/g, 'null')
      .replace(/\band\b/g, '&&')
      .replace(/\bor\b/g, '||')
      .replace(/\bnot\s+/g, '!')
      .replace(/==/g, '===')
      .replace(/!=/g, '!==')
      .replace(/print\(/g, 'console.log(');

    // Handle Python inline ternary: return "HIGHER" if guess < secret else "LOWER"
    const inlineIf = line.match(/^return\s+(.+?)\s+if\s+(.+?)\s+else\s+(.+)$/);
    if (inlineIf) {
      out.push(`return (${inlineIf[2]}) ? (${inlineIf[1]}) : (${inlineIf[3]});`);
      continue;
    }

    if (line.startsWith('def ') && line.endsWith(':')) {
      const sig = line.slice(4, -1);
      out.push(`function ${sig} {`);
      indentStack.push(indent + 4);
    } else if (line.startsWith('if ') && line.endsWith(':')) {
      out.push(`if (${line.slice(3, -1)}) {`);
      indentStack.push(indent + 4);
    } else if (line.startsWith('elif ') && line.endsWith(':')) {
      out.push(`else if (${line.slice(5, -1)}) {`);
      indentStack.push(indent + 4);
    } else if (line === 'else:') {
      out.push('else {');
      indentStack.push(indent + 4);
    } else if (line.startsWith('for ') && line.includes(' in ') && line.endsWith(':')) {
      const m = line.match(/^for\s+(\w+)\s+in\s+(.+):$/);
      if (m) {
        out.push(`for (const ${m[1]} of ${m[2]}) {`);
        indentStack.push(indent + 4);
      }
    } else if (line.startsWith('while ') && line.endsWith(':')) {
      out.push(`while (${line.slice(6, -1)}) {`);
      indentStack.push(indent + 4);
    } else if (/^[a-zA-Z_]\w*\s*=[^=]/.test(line) && !line.startsWith('return ')) {
      const varName = line.split('=')[0].trim();
      out.push(`var ${varName} = ${line.slice(line.indexOf('=') + 1).trim()};`);
    } else {
      out.push(`${line};`);
    }
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    out.push('}');
  }

  return out.join('\n');
}

/**
 * Zero-Trust Client-side Sandbox (NFR-03, AC-07.1, AC-07.2).
 * Executes user code strictly inside `<iframe sandbox="allow-scripts">` (NO allow-same-origin)
 * with strict CSP and a hard 3,000ms Watchdog Kill Switch that destroys the iframe on infinite loops.
 */
export function ClientSandbox({ code, language, testCases, onRunComplete }: ClientSandboxProps) {
  const [iframeKey, setIframeKey] = useState(0);
  const [srcDoc, setSrcDoc] = useState<string>('');
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<SandboxRunSummary | null>(null);
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const evaluateTests = (logs: string[], error?: string): SandboxRunSummary['testResults'] => {
    const joinedOutput = logs.join('\n');
    return testCases.map((tc) => {
      let passed = !error;
      if (passed && tc.expectedOutputContains) {
        passed = joinedOutput.includes(tc.expectedOutputContains);
      }
      if (passed && tc.requiredCodePattern) {
        passed = code.includes(tc.requiredCodePattern);
      }
      if (passed && tc.forbiddenCodePattern) {
        passed = !joinedOutput.includes(tc.forbiddenCodePattern);
      }
      return {
        id: tc.id,
        titleVi: tc.titleVi,
        passed,
        hint: tc.assertionHint,
      };
    });
  };

  const runCode = () => {
    if (watchdogRef.current) clearTimeout(watchdogRef.current);
    setRunning(true);
    const startTime = performance.now();
    const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    const jsToRun = language === 'python' ? buildExecutableJsFromPython(code) : code;
    const escapedCode = JSON.stringify(jsToRun);

    const handleMessage = (event: MessageEvent) => {
      if (!event.data || event.data.runId !== runId) return;
      window.removeEventListener('message', handleMessage);
      if (watchdogRef.current) clearTimeout(watchdogRef.current);

      const durationMs = Math.round(performance.now() - startTime);
      const logs: string[] = Array.isArray(event.data.logs) ? event.data.logs : [];
      const error: string | undefined = event.data.error;
      const result: SandboxRunSummary = {
        logs,
        error,
        timedOut: false,
        durationMs,
        testResults: evaluateTests(logs, error),
      };
      setRunning(false);
      setSummary(result);
      onRunComplete?.(result);
    };

    window.addEventListener('message', handleMessage);

    // 3,000ms Hard Watchdog Kill Switch (AC-07.1)
    watchdogRef.current = setTimeout(() => {
      window.removeEventListener('message', handleMessage);
      setSrcDoc(''); // Destroys the hung iframe immediately!
      setIframeKey((k) => k + 1);
      const timeoutMsg =
        '⏱️ Watchdog 3000ms đã ngắt chương trình: phát hiện vòng lặp vô hạn hoặc chạy quá lâu! Hãy kiểm tra điều kiện dừng của vòng lặp nhé.';
      const result: SandboxRunSummary = {
        logs: [],
        error: timeoutMsg,
        timedOut: true,
        durationMs: 3000,
        testResults: evaluateTests([], timeoutMsg),
      };
      setRunning(false);
      setSummary(result);
      onRunComplete?.(result);
    }, 3000);

    const html = `<!doctype html>
<html>
<head>
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline';">
</head>
<body>
<script>
  (function() {
    const logs = [];
    const origLog = console.log;
    console.log = function(...args) {
      logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
      origLog.apply(console, args);
    };
    try {
      const fn = new Function(${escapedCode});
      fn();
      window.parent.postMessage({ runId: ${JSON.stringify(runId)}, logs }, '*');
    } catch (err) {
      window.parent.postMessage({ runId: ${JSON.stringify(runId)}, logs, error: String(err && err.message ? err.message : err) }, '*');
    }
  })();
</script>
</body>
</html>`;

    setIframeKey((k) => k + 1);
    setSrcDoc(html);
  };

  const allPassed =
    summary !== null && summary.testResults.length > 0 && summary.testResults.every((t) => t.passed);

  return (
    <div className="sv-card flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span className="text-sm font-bold">Live Zero-Trust Sandbox</span>
        </div>
        <button
          type="button"
          onClick={runCode}
          disabled={running}
          className="sv-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-xs"
        >
          <Play className="h-3.5 w-3.5" />
          <span>{running ? 'Đang chạy...' : 'Chạy & Kiểm thử'}</span>
        </button>
      </div>

      {/* Hidden isolated null-origin iframe: allow-scripts ONLY, NEVER allow-same-origin */}
      {srcDoc && (
        <iframe
          key={iframeKey}
          title="STEAMVERSE Isolated Sandbox"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="hidden"
        />
      )}

      {/* Console Output */}
      <div className="rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5 text-slate-100">
        <div className="font-mono-num mb-2 flex items-center justify-between text-[11px] text-slate-400">
          <span>CONSOLE ({language.toUpperCase()}) • NULL ORIGIN • WATCHDOG 3000ms</span>
          {summary && <span>{summary.durationMs}ms</span>}
        </div>
        {!summary ? (
          <div className="font-mono-num text-xs text-amber-300">
            Nhấn &quot;Chạy &amp; Kiểm thử&quot; để chạy mã nguồn an toàn trên trình duyệt...
          </div>
        ) : (
          <div className="font-mono-num space-y-1 text-xs">
            {summary.logs.map((line, i) => (
              <div key={i} className="text-emerald-300">
                &gt; {line}
              </div>
            ))}
            {summary.error && (
              <div className="flex items-start gap-1.5 text-rose-400">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{summary.error}</span>
              </div>
            )}
            {summary.logs.length === 0 && !summary.error && (
              <div className="text-slate-400">(Không có dữ liệu in ra Console)</div>
            )}
          </div>
        )}
      </div>

      {/* Automatic Test Cases (Colorblind-safe: Icon + Text + Color) */}
      <div>
        <div className="mb-2 flex items-center justify-between text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
          <span>TEST CASES TỰ ĐỘNG</span>
          {allPassed && (
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-500">
              ✓ Đạt 100%
            </span>
          )}
        </div>
        <div className="space-y-1.5">
          {(summary ? summary.testResults : testCases.map((t) => ({ id: t.id, titleVi: t.titleVi, passed: false, hint: t.assertionHint }))).map(
            (tc) => (
              <div
                key={tc.id}
                className="flex items-start gap-2 rounded-lg p-2 text-xs"
                style={{
                  background: !summary
                    ? 'var(--bg-subtle)'
                    : tc.passed
                      ? 'rgba(16,185,129,0.12)'
                      : 'rgba(225,29,72,0.12)',
                  color: !summary
                    ? 'var(--text-secondary)'
                    : tc.passed
                      ? '#10b981'
                      : 'var(--danger)',
                }}
              >
                {!summary ? (
                  <span className="font-bold">○</span>
                ) : tc.passed ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : (
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                )}
                <div>
                  <div className="font-bold">{tc.titleVi}</div>
                  {summary && !tc.passed && (
                    <div className="mt-0.5 opacity-90">Gợi ý: {tc.hint}</div>
                  )}
                </div>
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
