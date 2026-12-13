export type SlimeAlgorithmId = 'merge_sort' | 'bubble_sort';

export interface SlimeFrame {
  stepIndex: number;
  groups: number[][];
  activeGroupIndex: number;
  highlightValues: number[];
  sortedValues: number[];
  stepKey: string;
  pyLine: number;
  jsLine: number;
  thinkingBadge: string;
  explanationVi: string;
  outputLine: string;
  pitchValue: number;
  isComplete?: boolean;
}

export interface SlimeAlgorithmTrace {
  algorithm: SlimeAlgorithmId;
  title: string;
  inputArray: number[];
  pythonCode: string[];
  javascriptCode: string[];
  frames: SlimeFrame[];
}

export const MERGE_SORT_PY = [
  'def merge_sort(arr):',
  '    if len(arr) <= 1:',
  '        return arr',
  '    mid = len(arr) // 2',
  '    left = merge_sort(arr[:mid])',
  '    right = merge_sort(arr[mid:])',
  '    return merge(left, right)',
  'result = merge_sort(data)',
  'print(result)',
];

export const MERGE_SORT_JS = [
  'function mergeSort(arr) {',
  '  if (arr.length <= 1) {',
  '    return arr;',
  '  const mid = Math.floor(arr.length / 2);',
  '  const left = mergeSort(arr.slice(0, mid));',
  '  const right = mergeSort(arr.slice(mid));',
  '  return merge(left, right);',
  'const result = mergeSort(data);',
  'console.log(result);',
];

export const BUBBLE_SORT_PY = [
  'def bubble_sort(arr):',
  '    n = len(arr)',
  '    for i in range(n):',
  '        for j in range(0, n - i - 1):',
  '            if arr[j] > arr[j + 1]:',
  '                arr[j], arr[j + 1] = arr[j + 1], arr[j]',
  '    return arr',
  'print(bubble_sort(data))',
];

export const BUBBLE_SORT_JS = [
  'function bubbleSort(arr) {',
  '  const n = arr.length;',
  '  for (let i = 0; i < n; i++) {',
  '    for (let j = 0; j < n - i - 1; j++) {',
  '      if (arr[j] > arr[j + 1]) {',
  '        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];',
  '  return arr;',
  'console.log(bubbleSort(data));',
];

export function sanitizeSlimeInput(input: number[]): number[] {
  const cleaned = input
    .filter((n) => Number.isFinite(n))
    .map((n) => Math.max(1, Math.min(99, Math.round(n))))
    .slice(0, 10);
  if (cleaned.length < 3) {
    return [7, 4, 2, 1, 8, 3, 6, 5];
  }
  return cleaned;
}

/**
 * Generates a deterministic frame-by-frame trace for Merge Sort with 1-1 Python & JS line mapping.
 */
export function generateMergeSortTrace(rawInput: number[] = [7, 4, 2, 1, 8, 3, 6, 5]): SlimeAlgorithmTrace {
  const data = sanitizeSlimeInput(rawInput);
  const frames: SlimeFrame[] = [];

  const pushFrame = (frame: Omit<SlimeFrame, 'stepIndex'>) => {
    frames.push({ ...frame, stepIndex: frames.length });
  };

  pushFrame({
    groups: [[...data]],
    activeGroupIndex: 0,
    highlightValues: [],
    sortedValues: [],
    stepKey: 'init',
    pyLine: 0,
    jsLine: 0,
    thinkingBadge: '01. NHÌN — Khởi tạo',
    explanationVi: `Quan sát đội quân ${data.length} Slime cần xếp tăng dần: [${data.join(', ')}]`,
    outputLine: `data = [${data.join(', ')}]`,
    pitchValue: data[0],
  });

  // Level-by-level divide phase (clear visual hierarchy in brackets)
  let currentGroups: number[][] = [[...data]];
  while (currentGroups.some((g) => g.length > 1)) {
    const nextGroups: number[][] = [];
    for (const grp of currentGroups) {
      if (grp.length <= 1) {
        nextGroups.push(grp);
      } else {
        const mid = Math.floor(grp.length / 2);
        nextGroups.push(grp.slice(0, mid), grp.slice(mid));
      }
    }
    pushFrame({
      groups: nextGroups.map((g) => [...g]),
      activeGroupIndex: 0,
      highlightValues: nextGroups[0] ?? [],
      sortedValues: [],
      stepKey: 'divide',
      pyLine: 3,
      jsLine: 3,
      thinkingBadge: '02. TÁCH — Chia đôi mảng',
      explanationVi: `Tách bài toán lớn thành ${nextGroups.length} nhóm nhỏ để dễ xử lý từng cặp.`,
      outputLine: nextGroups.map((g) => `[${g.join(',')}]`).join(' '),
      pitchValue: nextGroups[0]?.[0] ?? 4,
    });
    currentGroups = nextGroups;
  }

  // Bottom-up merge phase showing comparisons and sorted merges
  while (currentGroups.length > 1) {
    const mergedGroups: number[][] = [];
    for (let i = 0; i < currentGroups.length; i += 2) {
      if (i + 1 >= currentGroups.length) {
        mergedGroups.push(currentGroups[i]);
        continue;
      }
      const left = currentGroups[i];
      const right = currentGroups[i + 1];

      // Show comparison frame
      pushFrame({
        groups: currentGroups.map((g) => [...g]),
        activeGroupIndex: i,
        highlightValues: [left[0], right[0]],
        sortedValues: [],
        stepKey: 'compare',
        pyLine: 6,
        jsLine: 6,
        thinkingBadge: '03. TÌM — Quy luật so sánh',
        explanationVi: `So sánh đầu nhóm [${left.join(', ')}] và [${right.join(', ')}]: chọn Slime nhỏ hơn đứng trước!`,
        outputLine: `compare(${left[0]}, ${right[0]}) -> min = ${Math.min(left[0], right[0])}`,
        pitchValue: Math.min(left[0], right[0]),
      });

      const merged: number[] = [];
      let l = 0;
      let r = 0;
      while (l < left.length && r < right.length) {
        if (left[l] <= right[r]) merged.push(left[l++]);
        else merged.push(right[r++]);
      }
      while (l < left.length) merged.push(left[l++]);
      while (r < right.length) merged.push(right[r++]);
      mergedGroups.push(merged);
    }

    currentGroups = mergedGroups;
    pushFrame({
      groups: currentGroups.map((g) => [...g]),
      activeGroupIndex: 0,
      highlightValues: currentGroups[0] ?? [],
      sortedValues: currentGroups.length === 1 ? [...currentGroups[0]] : [],
      stepKey: 'merge',
      pyLine: 6,
      jsLine: 6,
      thinkingBadge: '04. TỔNG HỢP — Ghép mảng đã xếp',
      explanationVi: `Tổng hợp thành ${currentGroups.length} nhóm đã tăng dần: ${currentGroups.map((g) => `[${g.join(', ')}]`).join(' ')}`,
      outputLine: currentGroups.map((g) => `[${g.join(', ')}]`).join(' + '),
      pitchValue: currentGroups[0]?.[currentGroups[0].length - 1] ?? 6,
    });
  }

  const finalArr = currentGroups[0] ?? [...data].sort((a, b) => a - b);
  pushFrame({
    groups: [finalArr],
    activeGroupIndex: 0,
    highlightValues: [...finalArr],
    sortedValues: [...finalArr],
    stepKey: 'complete',
    pyLine: 8,
    jsLine: 8,
    thinkingBadge: '05. KIỂM TRA — Hoàn tất ✓',
    explanationVi: `Kiểm tra kết quả: Toàn bộ ${finalArr.length} Slime đã xếp hàng tăng dần theo chuẩn O(n log n)!`,
    outputLine: `[${finalArr.join(', ')}]`,
    pitchValue: finalArr[finalArr.length - 1] ?? 8,
    isComplete: true,
  });

  return {
    algorithm: 'merge_sort',
    title: 'Merge Sort — Chia để trị (Slime Visualizer)',
    inputArray: data,
    pythonCode: MERGE_SORT_PY,
    javascriptCode: MERGE_SORT_JS,
    frames,
  };
}

/**
 * Generates a deterministic frame-by-frame trace for Bubble Sort with 1-1 Python & JS line mapping.
 */
export function generateBubbleSortTrace(rawInput: number[] = [6, 3, 8, 2, 5, 1]): SlimeAlgorithmTrace {
  const data = sanitizeSlimeInput(rawInput);
  const arr = [...data];
  const frames: SlimeFrame[] = [];
  const sortedIndices = new Set<number>();

  const pushFrame = (frame: Omit<SlimeFrame, 'stepIndex'>) => {
    frames.push({ ...frame, stepIndex: frames.length });
  };

  pushFrame({
    groups: [[...arr]],
    activeGroupIndex: 0,
    highlightValues: [],
    sortedValues: [],
    stepKey: 'init',
    pyLine: 0,
    jsLine: 0,
    thinkingBadge: '01. NHÌN — Khởi tạo',
    explanationVi: `Bắt đầu Bubble Sort trên mảng [${arr.join(', ')}]: Slime lớn nhất sẽ nổi dần về cuối hàng.`,
    outputLine: `data = [${arr.join(', ')}]`,
    pitchValue: arr[0],
  });

  const n = arr.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    for (let j = 0; j < n - i - 1; j++) {
      const a = arr[j];
      const b = arr[j + 1];
      pushFrame({
        groups: [[...arr]],
        activeGroupIndex: 0,
        highlightValues: [a, b],
        sortedValues: Array.from(sortedIndices).map((idx) => arr[idx]),
        stepKey: 'compare',
        pyLine: 4,
        jsLine: 4,
        thinkingBadge: '03. TÌM — So sánh liền kề',
        explanationVi: `So sánh cặp liền kề (${a} và ${b}): ${a > b ? `${a} > ${b} → Cần hoán đổi!` : `${a} ≤ ${b} → Giữ nguyên.`}`,
        outputLine: `if arr[${j}] (${a}) > arr[${j + 1}] (${b})`,
        pitchValue: Math.max(a, b),
      });

      if (a > b) {
        arr[j] = b;
        arr[j + 1] = a;
        swapped = true;
        pushFrame({
          groups: [[...arr]],
          activeGroupIndex: 0,
          highlightValues: [b, a],
          sortedValues: Array.from(sortedIndices).map((idx) => arr[idx]),
          stepKey: 'swap',
          pyLine: 5,
          jsLine: 5,
          thinkingBadge: '04. VIẾT — Hoán đổi vị trí',
          explanationVi: `Hoán đổi ${a} và ${b} để số lớn hơn dịch về phía cuối hàng!`,
          outputLine: `swap -> [${arr.join(', ')}]`,
          pitchValue: a,
        });
      }
    }
    sortedIndices.add(n - i - 1);
    if (!swapped) break;
  }

  pushFrame({
    groups: [[...arr]],
    activeGroupIndex: 0,
    highlightValues: [...arr],
    sortedValues: [...arr],
    stepKey: 'complete',
    pyLine: 7,
    jsLine: 7,
    thinkingBadge: '05. KIỂM TRA — Hoàn tất ✓',
    explanationVi: `Xong! Toàn bộ ${arr.length} Slime đã nổi đúng vị trí tăng dần: [${arr.join(', ')}]`,
    outputLine: `[${arr.join(', ')}]`,
    pitchValue: arr[arr.length - 1] ?? 8,
    isComplete: true,
  });

  return {
    algorithm: 'bubble_sort',
    title: 'Bubble Sort — Nổi bọt (Slime Visualizer)',
    inputArray: data,
    pythonCode: BUBBLE_SORT_PY,
    javascriptCode: BUBBLE_SORT_JS,
    frames,
  };
}

export function generateSlimeTrace(
  algorithm: SlimeAlgorithmId,
  input?: number[],
): SlimeAlgorithmTrace {
  if (algorithm === 'bubble_sort') {
    return generateBubbleSortTrace(input);
  }
  return generateMergeSortTrace(input);
}
