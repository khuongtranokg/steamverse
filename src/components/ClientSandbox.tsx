'use client';

import React, { useRef, useState } from 'react';
import { Play, ShieldCheck, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

export interface SandboxTestResult {
  passed: boolean;
  logs: string[];
  error?: string;
  timedOut: boolean;
  durationMs: number;
}

interface ClientSandboxProps {
  code: string;
  lang: 'py' | 'js';
  expectedOutputContains: string;
  requiredFixPattern: string;
  onResult?: (res: SandboxTestResult) => void;
}

function transpileSimplePython(py: string): string {
  const lines = py.split('\n');
  const out: string[] = [];
  const stack = [0];
  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const indent = raw.length - raw.trimStart().length;
    while (indent < stack[stack.length - 1]) {
      stack.pop();
      out.push('}');
    }
    const line = trimmed
      .replace(/\bTrue\b/g, 'true')
      .replace(/\bFalse\b/g, 'false')
      .replace(/\bNone\b/g, 'null')
      .replace(/\band\b/g, '&&')
      .replace(/\bor\b/g, '||')
      .replace(/\bnot\s+/g, '!')
      .replace(/==/g, '===')
      .replace(/!=/g, '!==')
      .replace(/print\(/g, 'console.log(')
      .replace(/len\((\w+)\)/g, '$1.length')
      .replace(/sorted\(([^)]+)\)/g, '[...($1)].sort((a,b)=>a-b)');

    if (line.startsWith('def ') && line.endsWith(':')) {
      out.push(`function ${line.slice(4, -1)} {`);
      stack.push(indent + 4);
    } else if (line.startsWith('if ') && line.endsWith(':')) {
      out.push(`if (${line.slice(3, -1)}) {`);
      stack.push(indent + 4);
    } else if (line === 'else:') {
      out.push('else {');
      stack.push(indent + 4);
    } else if (/^for\s+(\w+)\s+in\s+range\((.+)\):$/.test(line)) {
      const m = line.match(/^for\s+(\w+)\s+in\s+range\((.+)\):$/)!;
      out.push(`for (let ${m[1]} = 0; ${m[1]} < ${m[2]}; ${m[1]}++) {`);
      stack.push(indent + 4);
    } else if (/^(\w+),\s*(\w+)\s*=\s*(\w+),\s*(\w+)$/.test(line)) {
      const m = line.match(/^(\w+),\s*(\w+)\s*=\s*(\w+),\s*(\w+)$/)!;
      out.push(`[${m[1]}, ${m[2]}] = [${m[3]}, ${m[4]}];`);
    } else if (line.includes('not in ')) {
      const m = line.match(/^(\w+)\s*=\s*(\w+)\s+not\s+in\s+(\w+)$/);
      if (m) out.push(`var ${m[1]} = !${m[3]}.has(${m[2]});`);
      else out.push(`${line};`);
    } else if (/^\w+\s*=\s*\{".*"\}$/.test(line)) {
      const [lhs, rhs] = line.split('=');
      out.push(`var ${lhs.trim()} = new Set([${rhs.trim().slice(1, -1)}]);`);
    } else if (/^\[x for x in (\w+) if (.+)\]$/.test(line.split('=').slice(1).join('=').trim())) {
      const lhs = line.split('=')[0].trim();
      const rhs = line.split('=').slice(1).join('=').trim();
      const m = rhs.match(/^\[x for x in (\w+) if (.+)\]$/)!;
      out.push(`var ${lhs} = ${m[1]}.filter(x => ${m[2]});`);
    } else if (/^[a-zA-Z_]\w*\s*=[^=]/.test(line) && !line.startsWith('return ')) {
      const idx = line.indexOf('=');
      out.push(`var ${line.slice(0, idx).trim()} = ${line.slice(idx + 1).trim()};`);
    } else {
      out.push(`${line};`);
    }
  }
  while (stack.length > 1) {
    stack.pop();
    out.push('}');
  }
  return out.join('\n');
}

export function ClientSandbox({
  code,
  lang,
  expectedOutputContains,
  requiredFixPattern,
  onResult,
}: ClientSandboxProps) {
  const [iframeKey, setIframeKey] = useState(0);
  const [srcDoc, setSrcDoc] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SandboxTestResult | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleRun = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setRunning(true);
    const t0 = performance.now();
    const runId = `sv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const jsCode = lang === 'py' ? transpileSimplePython(code) : code;

    const onMsg = (ev: MessageEvent) => {
      if (!ev.data || ev.data.runId !== runId) return;
      window.removeEventListener('message', onMsg);
      if (timerRef.current) clearTimeout(timerRef.current);
      const logs: string[] = Array.isArray(ev.data.logs) ? ev.data.logs : [];
      const err: string | undefined = ev.data.error;
      const joined = logs.join('\n');
      const passed =
        !err && joined.includes(expectedOutputContains) && code.includes(requiredFixPattern);
      const summary: SandboxTestResult = {
        passed,
        logs,
        error: err,
        timedOut: false,
        durationMs: Math.round(performance.now() - t0),
      };
      setRunning(false);
      setResult(summary);
      onResult?.(summary);
    };

    window.addEventListener('message', onMsg);

    timerRef.current = setTimeout(() => {
      window.removeEventListener('message', onMsg);
      setSrcDoc('');
      setIframeKey((k) => k + 1);
      const summary: SandboxTestResult = {
        passed: false,
        logs: [],
        error: '⏱️ Watchdog 3000ms ngắt vòng lặp vô hạn! Kiểm tra lại điều kiện dừng nhé.',
        timedOut: true,
        durationMs: 3000,
      };
      setRunning(false);
      setResult(summary);
      onResult?.(summary);
    }, 3000);

    const html = `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline';"></head><body><script>
      (function(){
        const logs = [];
        console.log = (...a) => logs.push(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' '));
        try {
          new Function(${JSON.stringify(jsCode)})();
          window.parent.postMessage({ runId: ${JSON.stringify(runId)}, logs }, '*');
        } catch (e) {
          window.parent.postMessage({ runId: ${JSON.stringify(runId)}, logs, error: String(e && e.message ? e.message : e) }, '*');
        }
      })();
    </script></body></html>`;

    setIframeKey((k) => k + 1);
    setSrcDoc(html);
  };

  return (
    <div className="sv-card flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-sm font-extrabold">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>Zero-Trust Sandbox</span>
        </div>
        <button
          type="button"
          onClick={handleRun}
          disabled={running}
          className="sv-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-xs"
        >
          <Play className="h-3.5 w-3.5" />
          <span>{running ? 'Đang chạy...' : 'Chạy & Kiểm thử'}</span>
        </button>
      </div>

      {srcDoc && (
        <iframe
          key={iframeKey}
          title="Isolated Sandbox"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="hidden"
        />
      )}

      <div className="font-mono-num rounded-xl border border-slate-800 bg-[#0b0e14] p-3.5 text-xs text-slate-200">
        <div className="mb-1.5 flex justify-between text-[10px] text-slate-500">
          <span>NULL-ORIGIN IFRAME • WATCHDOG 3000ms</span>
          {result && <span>{result.durationMs}ms</span>}
        </div>
        {!result ? (
          <div className="text-amber-300">Bấm &quot;Chạy &amp; Kiểm thử&quot; để kiểm tra đoạn sửa Bug AI!</div>
        ) : (
          <div className="space-y-1">
            {result.logs.map((l, i) => (
              <div key={i} className="text-emerald-300">
                &gt; {l}
              </div>
            ))}
            {result.error && (
              <div className="flex items-start gap-1.5 text-rose-400">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{result.error}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {result && (
        <div
          className="flex items-center gap-2 rounded-xl p-2.5 text-xs font-bold"
          style={{
            background: result.passed ? 'rgba(16,185,129,0.14)' : 'rgba(225,29,72,0.14)',
            color: result.passed ? '#10b981' : 'var(--danger)',
          }}
        >
          {result.passed ? (
            <>
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>✓ Đã bắt sống Bug AI thành công! Sẵn sàng nhận Algo Flex Card 9:16!</span>
            </>
          ) : (
            <>
              <XCircle className="h-4 w-4 shrink-0" />
              <span>✕ Chưa đạt! Đầu ra cần chứa &quot;{expectedOutputContains}&quot; và mã có mẫu &quot;{requiredFixPattern}&quot;.</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
