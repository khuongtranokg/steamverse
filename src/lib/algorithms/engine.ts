import { AlgoSlug, CaptureStepTiming } from '@/lib/automation/contracts';
import { ALGORITHM_REGISTRY } from './registry';

export interface MazeCellState {
  row: number;
  col: number;
  wall: boolean;
  visited: boolean;
  inQueue: boolean;
  isCurrent: boolean;
  isPath: boolean;
  isStart: boolean;
  isGoal: boolean;
}

export interface AlgorithmFrame {
  stepIndex: number;
  groups: number[][];
  activeGroupIndex: number;
  activeValues: number[];
  sweatingValues: number[]; // Emotional Slime ASMR: sweats right before swap/crash!
  sortedValues: number[];
  pivotValue?: number;
  targetValue?: number;
  mazeGrid?: MazeCellState[][];
  pyLine: number;
  jsLine: number;
  comparisons: number;
  swaps: number;
  thinkingBadge: string;
  explanationVi: string;
  outputLine: string;
  pitchValue: number;
  event: CaptureStepTiming['event'];
  bugCrashed?: boolean;
  isComplete?: boolean;
}

export interface AlgorithmTrace {
  algo: AlgoSlug;
  title: string;
  inputArray: number[];
  codePy: string[];
  codeJs: string[];
  totalComparisons: number;
  totalSwaps: number;
  frames: AlgorithmFrame[];
}

export function sanitizeArrayInput(raw?: number[] | string, fallback: number[] = [7, 4, 2, 1, 8, 3, 6, 5]): number[] {
  let nums: number[] = [];
  if (typeof raw === 'string') {
    nums = raw
      .split(/[\s,;-]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n));
  } else if (Array.isArray(raw)) {
    nums = raw.filter((n) => Number.isFinite(n));
  }
  const clean = nums.map((n) => Math.max(1, Math.min(99, Math.round(n)))).slice(0, 12);
  return clean.length >= 4 ? clean : [...fallback];
}

function buildMergeSortTrace(data: number[], bugMode: boolean): AlgorithmTrace {
  const mod = ALGORITHM_REGISTRY['merge-sort'];
  const frames: AlgorithmFrame[] = [];
  let comparisons = 0;
  let swaps = 0;

  const push = (f: Omit<AlgorithmFrame, 'stepIndex' | 'comparisons' | 'swaps'>) => {
    frames.push({ ...f, stepIndex: frames.length, comparisons, swaps });
  };

  push({
    groups: [[...data]],
    activeGroupIndex: 0,
    activeValues: [],
    sweatingValues: [],
    sortedValues: [],
    pyLine: 0,
    jsLine: 0,
    thinkingBadge: '01. NHÌN — Khởi tạo',
    explanationVi: `Đội quân ${data.length} Slime hỗn loạn: [${data.join(', ')}]`,
    outputLine: `data = [${data.join(', ')}]`,
    pitchValue: data[0],
    event: 'divide',
  });

  if (bugMode) {
    push({
      groups: [[data[0]], [data[0]], [data[0]]],
      activeGroupIndex: 0,
      activeValues: [data[0]],
      sweatingValues: [data[0]],
      sortedValues: [],
      pyLine: 1,
      jsLine: 1,
      thinkingBadge: '🐛 AI BUG — Tràn Đệ Quy!',
      explanationVi: 'LỖI AI: Quên base case `len(arr) <= 1` khiến Slime bị tách vô hạn → Stack Overflow!',
      outputLine: 'RecursionError: maximum recursion depth exceeded!',
      pitchValue: 1,
      event: 'bug_crash',
      bugCrashed: true,
    });
    return {
      algo: 'merge-sort',
      title: mod.title,
      inputArray: data,
      codePy: mod.codePy,
      codeJs: mod.codeJs,
      totalComparisons: comparisons,
      totalSwaps: swaps,
      frames,
    };
  }

  let groups: number[][] = [[...data]];
  while (groups.some((g) => g.length > 1)) {
    const next: number[][] = [];
    for (const g of groups) {
      if (g.length <= 1) next.push(g);
      else {
        const mid = Math.floor(g.length / 2);
        next.push(g.slice(0, mid), g.slice(mid));
      }
    }
    push({
      groups: next.map((g) => [...g]),
      activeGroupIndex: 0,
      activeValues: next[0] ?? [],
      sweatingValues: [],
      sortedValues: [],
      pyLine: 3,
      jsLine: 3,
      thinkingBadge: '02. TÁCH — Chia đôi mảng',
      explanationVi: `Tách đôi thành ${next.length} nhóm con độc lập trong ngoặc [ ]`,
      outputLine: next.map((g) => `[${g.join(',')}]`).join(' '),
      pitchValue: next[0]?.[0] ?? 4,
      event: 'divide',
    });
    groups = next;
  }

  while (groups.length > 1) {
    const mergedGroups: number[][] = [];
    for (let i = 0; i < groups.length; i += 2) {
      if (i + 1 >= groups.length) {
        mergedGroups.push(groups[i]);
        continue;
      }
      const left = groups[i];
      const right = groups[i + 1];
      const merged: number[] = [];
      let l = 0;
      let r = 0;

      while (l < left.length && r < right.length) {
        comparisons++;
        push({
          groups: groups.map((g) => [...g]),
          activeGroupIndex: i,
          activeValues: [left[l], right[r]],
          sweatingValues: left[l] > right[r] ? [left[l]] : [right[r]],
          sortedValues: [],
          pyLine: 6,
          jsLine: 6,
          thinkingBadge: '03. TÌM — So sánh đầu nhóm',
          explanationVi: `So sánh ${left[l]} vs ${right[r]} → Chọn ${Math.min(left[l], right[r])} đứng trước!`,
          outputLine: `compare(${left[l]}, ${right[r]}) -> ${Math.min(left[l], right[r])}`,
          pitchValue: Math.min(left[l], right[r]),
          event: 'compare',
        });
        if (left[l] <= right[r]) merged.push(left[l++]);
        else {
          swaps++;
          merged.push(right[r++]);
        }
      }
      while (l < left.length) merged.push(left[l++]);
      while (r < right.length) merged.push(right[r++]);
      mergedGroups.push(merged);
    }

    groups = mergedGroups;
    push({
      groups: groups.map((g) => [...g]),
      activeGroupIndex: 0,
      activeValues: groups[0] ?? [],
      sweatingValues: [],
      sortedValues: groups.length === 1 ? [...groups[0]] : [],
      pyLine: 6,
      jsLine: 6,
      thinkingBadge: '04. TỔNG HỢP — Ghép mảng',
      explanationVi: `Tổng hợp thành ${groups.length} nhóm đã tăng dần!`,
      outputLine: groups.map((g) => `[${g.join(',')}]`).join(' + '),
      pitchValue: groups[0]?.[groups[0].length - 1] ?? 6,
      event: 'merge',
    });
  }

  const finalArr = groups[0] ?? [...data].sort((a, b) => a - b);
  push({
    groups: [finalArr],
    activeGroupIndex: 0,
    activeValues: [...finalArr],
    sweatingValues: [],
    sortedValues: [...finalArr],
    pyLine: 7,
    jsLine: 7,
    thinkingBadge: '05. KIỂM TRA — Hoàn tất ✓',
    explanationVi: `Hoàn tất Merge Sort (${comparisons} so sánh, ${swaps} dịch chuyển) — chuẩn O(n log n)!`,
    outputLine: `[${finalArr.join(', ')}]`,
    pitchValue: finalArr[finalArr.length - 1] ?? 8,
    event: 'complete',
    isComplete: true,
  });

  return {
    algo: 'merge-sort',
    title: mod.title,
    inputArray: data,
    codePy: mod.codePy,
    codeJs: mod.codeJs,
    totalComparisons: comparisons,
    totalSwaps: swaps,
    frames,
  };
}

function buildBubbleSortTrace(data: number[], bugMode: boolean): AlgorithmTrace {
  const mod = ALGORITHM_REGISTRY['bubble-sort'];
  const arr = [...data];
  const frames: AlgorithmFrame[] = [];
  let comparisons = 0;
  let swaps = 0;
  const sortedVals: number[] = [];

  const push = (f: Omit<AlgorithmFrame, 'stepIndex' | 'comparisons' | 'swaps'>) => {
    frames.push({ ...f, stepIndex: frames.length, comparisons, swaps });
  };

  push({
    groups: [[...arr]],
    activeGroupIndex: 0,
    activeValues: [],
    sweatingValues: [],
    sortedValues: [],
    pyLine: 0,
    jsLine: 0,
    thinkingBadge: '01. NHÌN — Khởi tạo',
    explanationVi: `Bubble Sort trên [${arr.join(', ')}]: Slime lớn nhất nổi dần về cuối hàng.`,
    outputLine: `data = [${arr.join(', ')}]`,
    pitchValue: arr[0],
    event: 'compare',
  });

  if (bugMode) {
    const desc = [...arr].sort((a, b) => b - a);
    push({
      groups: [desc],
      activeGroupIndex: 0,
      activeValues: [desc[0], desc[desc.length - 1]],
      sweatingValues: desc,
      sortedValues: [],
      pyLine: 4,
      jsLine: 4,
      thinkingBadge: '🐛 AI BUG — Xếp Ngược Mảng!',
      explanationVi: `LỖI AI: Viết nhầm dấu \`<\` thay vì \`>\` làm đàn Slime xếp lộn ngược [${desc.join(', ')}]!`,
      outputLine: `WRONG_ORDER: [${desc.join(', ')}]`,
      pitchValue: 2,
      event: 'bug_crash',
      bugCrashed: true,
    });
    return {
      algo: 'bubble-sort',
      title: mod.title,
      inputArray: data,
      codePy: mod.codePy,
      codeJs: mod.codeJs,
      totalComparisons: 4,
      totalSwaps: 4,
      frames,
    };
  }

  const n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      const a = arr[j];
      const b = arr[j + 1];
      comparisons++;
      push({
        groups: [[...arr]],
        activeGroupIndex: 0,
        activeValues: [a, b],
        sweatingValues: a > b ? [a, b] : [],
        sortedValues: [...sortedVals],
        pyLine: 4,
        jsLine: 4,
        thinkingBadge: '03. TÌM — So sánh liền kề',
        explanationVi: `So sánh ${a} và ${b}: ${a > b ? `${a} > ${b} → Slime toát mồ hôi sắp đổi chỗ!` : 'Đúng thứ tự, giữ nguyên.'}`,
        outputLine: `if ${a} > ${b}`,
        pitchValue: Math.max(a, b),
        event: 'compare',
      });
      if (a > b) {
        arr[j] = b;
        arr[j + 1] = a;
        swaps++;
        swapped = true;
        push({
          groups: [[...arr]],
          activeGroupIndex: 0,
          activeValues: [b, a],
          sweatingValues: [],
          sortedValues: [...sortedVals],
          pyLine: 5,
          jsLine: 5,
          thinkingBadge: '04. VIẾT — Hoán đổi Swap',
          explanationVi: `Hoán đổi ${a} ↔ ${b}!`,
          outputLine: `swap -> [${arr.join(', ')}]`,
          pitchValue: a,
          event: 'swap',
        });
      }
    }
    sortedVals.push(arr[n - i - 1]);
    if (!swapped) break;
  }

  push({
    groups: [[...arr]],
    activeGroupIndex: 0,
    activeValues: [...arr],
    sweatingValues: [],
    sortedValues: [...arr],
    pyLine: 7,
    jsLine: 7,
    thinkingBadge: '05. KIỂM TRA — Hoàn tất ✓',
    explanationVi: `Hoàn tất Bubble Sort (${comparisons} so sánh, ${swaps} lần hoán đổi)!`,
    outputLine: `[${arr.join(', ')}]`,
    pitchValue: arr[arr.length - 1] ?? 8,
    event: 'complete',
    isComplete: true,
  });

  return {
    algo: 'bubble-sort',
    title: mod.title,
    inputArray: data,
    codePy: mod.codePy,
    codeJs: mod.codeJs,
    totalComparisons: comparisons,
    totalSwaps: swaps,
    frames,
  };
}

function buildQuickSortTrace(data: number[], bugMode: boolean): AlgorithmTrace {
  const mod = ALGORITHM_REGISTRY['quick-sort'];
  const arr = [...data];
  const frames: AlgorithmFrame[] = [];
  let comparisons = 0;
  let swaps = 0;

  const push = (f: Omit<AlgorithmFrame, 'stepIndex' | 'comparisons' | 'swaps'>) => {
    frames.push({ ...f, stepIndex: frames.length, comparisons, swaps });
  };

  push({
    groups: [[...arr]],
    activeGroupIndex: 0,
    activeValues: [],
    sweatingValues: [],
    sortedValues: [],
    pyLine: 0,
    jsLine: 0,
    thinkingBadge: '01. NHÌN — Khởi tạo',
    explanationVi: `Quick Sort trên [${arr.join(', ')}]: Chọn Slime chốt (Pivot) để chia 2 phe siêu tốc!`,
    outputLine: `data = [${arr.join(', ')}]`,
    pitchValue: arr[arr.length - 1],
    event: 'divide',
  });

  if (bugMode) {
    const dropped = arr.slice(0, arr.length - 2);
    push({
      groups: [dropped],
      activeGroupIndex: 0,
      activeValues: [arr[arr.length - 1]],
      sweatingValues: dropped,
      sortedValues: [],
      pyLine: 3,
      jsLine: 3,
      thinkingBadge: '🐛 AI BUG — Mất Slime Trùng Pivot!',
      explanationVi: 'LỖI AI: Dùng `<` và `>` làm biến mất các chú Slime có số trùng với Pivot!',
      outputLine: `DATA_LOSS: Còn ${dropped.length}/${arr.length} Slime!`,
      pitchValue: 1,
      event: 'bug_crash',
      bugCrashed: true,
    });
    return {
      algo: 'quick-sort',
      title: mod.title,
      inputArray: data,
      codePy: mod.codePy,
      codeJs: mod.codeJs,
      totalComparisons: 3,
      totalSwaps: 1,
      frames,
    };
  }

  function qs(low: number, high: number) {
    if (low >= high) return;
    const pivot = arr[high];
    push({
      groups: [arr.slice(0, low), arr.slice(low, high + 1), arr.slice(high + 1)].filter((g) => g.length > 0),
      activeGroupIndex: low > 0 ? 1 : 0,
      activeValues: [pivot],
      sweatingValues: [],
      sortedValues: [],
      pivotValue: pivot,
      pyLine: 2,
      jsLine: 2,
      thinkingBadge: '02. TÁCH — Chọn Pivot',
      explanationVi: `Chọn Slime chốt Pivot = ${pivot}. Các Slime ≤ ${pivot} sang trái, > ${pivot} sang phải!`,
      outputLine: `pivot = ${pivot}`,
      pitchValue: pivot,
      event: 'divide',
    });

    let i = low;
    for (let j = low; j < high; j++) {
      comparisons++;
      if (arr[j] <= pivot) {
        if (i !== j) {
          push({
            groups: [[...arr]],
            activeGroupIndex: 0,
            activeValues: [arr[i], arr[j]],
            sweatingValues: [arr[i], arr[j]],
            sortedValues: [],
            pivotValue: pivot,
            pyLine: 3,
            jsLine: 3,
            thinkingBadge: '03. TÌM — Phân hoạch Pivot',
            explanationVi: `${arr[j]} ≤ ${pivot} → Đổi chỗ ${arr[j]} ↔ ${arr[i]} về phe trái!`,
            outputLine: `partition swap(${arr[j]}, ${arr[i]})`,
            pitchValue: arr[j],
            event: 'swap',
          });
          [arr[i], arr[j]] = [arr[j], arr[i]];
          swaps++;
        }
        i++;
      }
    }
    if (i !== high) {
      [arr[i], arr[high]] = [arr[high], arr[i]];
      swaps++;
    }
    push({
      groups: [[...arr]],
      activeGroupIndex: 0,
      activeValues: [pivot],
      sweatingValues: [],
      sortedValues: [pivot],
      pivotValue: pivot,
      pyLine: 5,
      jsLine: 5,
      thinkingBadge: '04. TỔNG HỢP — Khóa Pivot',
      explanationVi: `Pivot = ${pivot} đã đứng đúng vị trí cố định tại chỉ số #${i}!`,
      outputLine: `fixed pivot ${pivot} -> [${arr.join(', ')}]`,
      pitchValue: pivot,
      event: 'merge',
    });

    qs(low, i - 1);
    qs(i + 1, high);
  }

  qs(0, arr.length - 1);

  push({
    groups: [[...arr]],
    activeGroupIndex: 0,
    activeValues: [...arr],
    sweatingValues: [],
    sortedValues: [...arr],
    pyLine: 6,
    jsLine: 6,
    thinkingBadge: '05. KIỂM TRA — Hoàn tất ✓',
    explanationVi: `Quick Sort về đích (${comparisons} so sánh, ${swaps} hoán đổi)!`,
    outputLine: `[${arr.join(', ')}]`,
    pitchValue: arr[arr.length - 1] ?? 8,
    event: 'complete',
    isComplete: true,
  });

  return {
    algo: 'quick-sort',
    title: mod.title,
    inputArray: data,
    codePy: mod.codePy,
    codeJs: mod.codeJs,
    totalComparisons: comparisons,
    totalSwaps: swaps,
    frames,
  };
}

function buildBinarySearchTrace(data: number[], bugMode: boolean): AlgorithmTrace {
  const mod = ALGORITHM_REGISTRY['binary-search'];
  const sorted = [...data].sort((a, b) => a - b);
  const target = sorted[Math.max(0, sorted.length - 2)];
  const frames: AlgorithmFrame[] = [];
  let comparisons = 0;

  const push = (f: Omit<AlgorithmFrame, 'stepIndex' | 'comparisons' | 'swaps'>) => {
    frames.push({ ...f, stepIndex: frames.length, comparisons, swaps: 0 });
  };

  push({
    groups: [[...sorted]],
    activeGroupIndex: 0,
    activeValues: [],
    sweatingValues: [],
    sortedValues: [],
    targetValue: target,
    pyLine: 1,
    jsLine: 1,
    thinkingBadge: '01. NHÌN — Mảng đã xếp',
    explanationVi: `Tìm Slime mục tiêu = ${target} trong dãy đã sắp xếp [${sorted.join(', ')}]`,
    outputLine: `target = ${target}`,
    pitchValue: target,
    event: 'divide',
  });

  if (bugMode) {
    const mid = Math.floor((sorted.length - 2 + sorted.length - 1) / 2);
    push({
      groups: [[...sorted]],
      activeGroupIndex: 0,
      activeValues: [sorted[mid]],
      sweatingValues: [sorted[mid]],
      sortedValues: [],
      targetValue: target,
      pyLine: 5,
      jsLine: 5,
      thinkingBadge: '🐛 AI BUG — Kẹt Vòng Lặp Vô Hạn!',
      explanationVi: `LỖI AI: Viết \`low = mid\` (quên +1) khiến con trỏ kẹt cứng tại mid=${mid} mãi mãi!`,
      outputLine: `WATCHDOG_TIMEOUT: Stuck at low=${mid}, mid=${mid}!`,
      pitchValue: 1,
      event: 'bug_crash',
      bugCrashed: true,
    });
    return {
      algo: 'binary-search',
      title: mod.title,
      inputArray: sorted,
      codePy: mod.codePy,
      codeJs: mod.codeJs,
      totalComparisons: 3,
      totalSwaps: 0,
      frames,
    };
  }

  let low = 0;
  let high = sorted.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const val = sorted[mid];
    comparisons++;
    const windowArr = sorted.slice(low, high + 1);
    push({
      groups: [windowArr],
      activeGroupIndex: 0,
      activeValues: [val],
      sweatingValues: val !== target ? [val] : [],
      sortedValues: val === target ? [val] : [],
      targetValue: target,
      pyLine: 3,
      jsLine: 3,
      thinkingBadge: '03. TÌM — Chặt đôi O(log n)',
      explanationVi:
        val === target
          ? `TRÚNG RỒI! arr[${mid}] = ${val} chính là mục tiêu ${target} chỉ sau ${comparisons} bước!`
          : val < target
            ? `arr[${mid}] = ${val} < ${target} → Loại bỏ toàn bộ nửa trái (low = mid + 1)!`
            : `arr[${mid}] = ${val} > ${target} → Loại bỏ toàn bộ nửa phải (high = mid - 1)!`,
      outputLine: `mid=${mid} (val=${val}) vs target=${target}`,
      pitchValue: val,
      event: val === target ? 'found' : 'compare',
      isComplete: val === target,
    });
    if (val === target) break;
    if (val < target) low = mid + 1;
    else high = mid - 1;
  }

  return {
    algo: 'binary-search',
    title: mod.title,
    inputArray: sorted,
    codePy: mod.codePy,
    codeJs: mod.codeJs,
    totalComparisons: comparisons,
    totalSwaps: 0,
    frames,
  };
}

function buildBfsMazeTrace(data: number[], bugMode: boolean): AlgorithmTrace {
  const mod = ALGORITHM_REGISTRY['bfs-maze'];
  // 5x5 deterministic maze (0 = open, 1 = wall)
  const WALLS = new Set(['0,2', '1,2', '2,2', '2,0', '3,3', '1,4']);
  const ROWS = 5;
  const COLS = 5;
  const startKey = '0,0';
  const goalKey = '4,4';

  const makeGrid = (
    visited: Set<string>,
    queue: Set<string>,
    curr: string,
    pathSet: Set<string>,
  ): MazeCellState[][] => {
    const grid: MazeCellState[][] = [];
    for (let r = 0; r < ROWS; r++) {
      const row: MazeCellState[] = [];
      for (let c = 0; c < COLS; c++) {
        const k = `${r},${c}`;
        row.push({
          row: r,
          col: c,
          wall: WALLS.has(k),
          visited: visited.has(k),
          inQueue: queue.has(k),
          isCurrent: curr === k,
          isPath: pathSet.has(k),
          isStart: k === startKey,
          isGoal: k === goalKey,
        });
      }
      grid.push(row);
    }
    return grid;
  };

  const frames: AlgorithmFrame[] = [];
  let comparisons = 0;

  if (bugMode) {
    const visited = new Set<string>(['0,0', '0,1']);
    frames.push({
      stepIndex: 0,
      groups: [[1, 2]],
      activeGroupIndex: 0,
      activeValues: [1],
      sweatingValues: [1],
      sortedValues: [],
      mazeGrid: makeGrid(visited, new Set(['0,0', '0,1']), '0,1', new Set()),
      pyLine: 7,
      jsLine: 7,
      comparisons: 12,
      swaps: 0,
      thinkingBadge: '🐛 AI BUG — Đi Vòng Tròn Vô Tận!',
      explanationVi: 'LỖI AI: Quên kiểm tra tập `visited` khiến Slime chạy đi chạy lại giữa (0,0) ↔ (0,1) mãi mãi!',
      outputLine: 'INFINITE_LOOP: Queue size exploded to 9999!',
      pitchValue: 1,
      event: 'bug_crash',
      bugCrashed: true,
    });
    return {
      algo: 'bfs-maze',
      title: mod.title,
      inputArray: data,
      codePy: mod.codePy,
      codeJs: mod.codeJs,
      totalComparisons: 12,
      totalSwaps: 0,
      frames,
    };
  }

  const queue: string[] = [startKey];
  const visited = new Set<string>([startKey]);
  const parent = new Map<string, string>();

  while (queue.length > 0) {
    const curr = queue.shift()!;
    comparisons++;
    const [r, c] = curr.split(',').map(Number);

    if (curr === goalKey) {
      const pathSet = new Set<string>();
      let node: string | undefined = goalKey;
      while (node) {
        pathSet.add(node);
        node = parent.get(node);
      }
      frames.push({
        stepIndex: frames.length,
        groups: [Array.from({ length: pathSet.size }, (_, idx) => idx + 1)],
        activeGroupIndex: 0,
        activeValues: [pathSet.size],
        sweatingValues: [],
        sortedValues: [pathSet.size],
        mazeGrid: makeGrid(visited, new Set(queue), curr, pathSet),
        pyLine: 5,
        jsLine: 5,
        comparisons,
        swaps: pathSet.size,
        thinkingBadge: '05. KIỂM TRA — Tìm Thấy Kho Báu ✓',
        explanationVi: `BFS tìm ra đường ngắn nhất dài ${pathSet.size - 1} bước tới kho báu (4,4)!`,
        outputLine: `FOUND shortest path = ${pathSet.size - 1} steps`,
        pitchValue: 8,
        event: 'complete',
        isComplete: true,
      });
      break;
    }

    const dirs = [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      const nk = `${nr},${nc}`;
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !WALLS.has(nk) && !visited.has(nk)) {
        visited.add(nk);
        parent.set(nk, curr);
        queue.push(nk);
      }
    }

    frames.push({
      stepIndex: frames.length,
      groups: [[r + 1, c + 1]],
      activeGroupIndex: 0,
      activeValues: [r + c + 1],
      sweatingValues: [],
      sortedValues: [],
      mazeGrid: makeGrid(visited, new Set(queue), curr, new Set()),
      pyLine: 4,
      jsLine: 4,
      comparisons,
      swaps: queue.length,
      thinkingBadge: '03. TÌM — Lan Sóng Queue',
      explanationVi: `Đang khám phá ô (${r},${c}) • Hàng đợi còn ${queue.length} ô lân cận`,
      outputLine: `pop (${r},${c}) | queue=${queue.length}`,
      pitchValue: (r + c) + 1,
      event: 'visit',
    });
  }

  return {
    algo: 'bfs-maze',
    title: mod.title,
    inputArray: data,
    codePy: mod.codePy,
    codeJs: mod.codeJs,
    totalComparisons: comparisons,
    totalSwaps: 0,
    frames,
  };
}

/**
 * Unified Deterministic Trace Engine for all 5 STEAMVERSE algorithms (normal & AI-Bug Hook modes).
 */
export function generateAlgorithmTrace(
  algo: AlgoSlug,
  rawArray?: number[] | string,
  options?: { bugMode?: boolean },
): AlgorithmTrace {
  const mod = ALGORITHM_REGISTRY[algo];
  const data = sanitizeArrayInput(rawArray, mod.defaultArray);
  const bugMode = Boolean(options?.bugMode);

  switch (algo) {
    case 'merge-sort':
      return buildMergeSortTrace(data, bugMode);
    case 'bubble-sort':
      return buildBubbleSortTrace(data, bugMode);
    case 'quick-sort':
      return buildQuickSortTrace(data, bugMode);
    case 'binary-search':
      return buildBinarySearchTrace(data, bugMode);
    case 'bfs-maze':
      return buildBfsMazeTrace(data, bugMode);
  }
}
