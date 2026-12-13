import { AlgoSlug, HookAngle, SortingAlgoSlug } from '@/lib/automation/contracts';

export type AlgorithmCategory = 'sorting' | 'searching' | 'pathfinding';

export interface BugPreset {
  id: string;
  labelVi: string;
  hook3sVi: string;
  buggyLinePy: number;
  buggyLineJs: number;
  buggyCodePy: string;
  buggyCodeJs: string;
  fixedCodePy: string;
  fixedCodeJs: string;
  expectedOutputContains: string;
  requiredFixPattern: string;
  explanationVi: string;
}

export interface FiveStepConfig {
  nhinQuestion: string;
  nhinChoices: string[];
  tachQuestion: string;
  tachSubtasks: string[];
  timQuestion: string;
  timPatterns: string[];
  kiemTraQuestion: string;
  kiemTraChoices: string[];
  kiemTraCorrectIndex: number;
}

export interface AlgorithmModule {
  slug: AlgoSlug;
  category: AlgorithmCategory;
  categoryLabelVi: string;
  title: string;
  shortTitle: string;
  taglineVi: string;
  timeComplexity: string;
  spaceComplexity: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  ageTiers: Array<'explorer' | 'creator' | 'builder' | 'innovator'>;
  supportedModes: Array<'learn' | 'race' | 'debug'>;
  defaultArray: number[];
  defaultOpponent?: SortingAlgoSlug;
  hashtags: string[];
  codePy: string[];
  codeJs: string[];
  bugPresets: BugPreset[];
  fiveStepConfig: FiveStepConfig;
}

export const ALGORITHM_REGISTRY: Record<AlgoSlug, AlgorithmModule> = {
  'merge-sort': {
    slug: 'merge-sort',
    category: 'sorting',
    categoryLabelVi: 'Sắp xếp (Sorting)',
    title: 'Merge Sort — Chia Để Trị Bằng Đội Quân Slime',
    shortTitle: 'Merge Sort',
    taglineVi: 'Tách đôi liên tục rồi tổng hợp siêu mượt — ổn định O(n log n) kể cả khi mảng đảo ngược!',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    difficulty: 'intermediate',
    ageTiers: ['creator', 'builder', 'innovator'],
    supportedModes: ['learn', 'race', 'debug'],
    defaultArray: [7, 4, 2, 1, 8, 3, 6, 5],
    defaultOpponent: 'bubble-sort',
    hashtags: ['#STEAMVERSE', '#MergeSort', '#SlimeASMR', '#ThuatToan', '#Python', '#JavaScript'],
    codePy: [
      'def merge_sort(arr):',
      '    if len(arr) <= 1:',
      '        return arr',
      '    mid = len(arr) // 2',
      '    left = merge_sort(arr[:mid])',
      '    right = merge_sort(arr[mid:])',
      '    return merge(left, right)',
      'print("SORTED:", merge_sort(data))',
    ],
    codeJs: [
      'function mergeSort(arr) {',
      '  if (arr.length <= 1) {',
      '    return arr;',
      '  const mid = Math.floor(arr.length / 2);',
      '  const left = mergeSort(arr.slice(0, mid));',
      '  const right = mergeSort(arr.slice(mid));',
      '  return merge(left, right);',
      'console.log("SORTED:", mergeSort(data));',
    ],
    bugPresets: [
      {
        id: 'off_by_one',
        labelVi: 'AI quên điều kiện dừng base case (<= 1)',
        hook3sVi: 'AI tự tin viết Merge Sort nhưng đàn Slime rơi vào vòng lặp đệ quy vô hạn vì thiếu đúng 1 dòng!',
        buggyLinePy: 1,
        buggyLineJs: 1,
        buggyCodePy: `def merge_sort(arr):\n    # BUG AI: Thiếu base case if len(arr) <= 1!\n    if len(arr) == 0:\n        return arr\n    mid = len(arr) // 2\n    return sorted(arr[:mid] + arr[mid:])\n\nprint("MERGE_PASS:", merge_sort([7, 4, 2, 1]))`,
        buggyCodeJs: `function mergeSort(arr) {\n  // BUG AI: Thiếu base case if (arr.length <= 1)!\n  if (arr.length === 0) return arr;\n  const mid = Math.floor(arr.length / 2);\n  return [...arr.slice(0, mid), ...arr.slice(mid)].sort((a, b) => a - b);\n}\nconsole.log("MERGE_PASS:", JSON.stringify(mergeSort([7, 4, 2, 1])));`,
        fixedCodePy: `def merge_sort(arr):\n    if len(arr) <= 1:\n        return arr\n    mid = len(arr) // 2\n    return sorted(arr[:mid] + arr[mid:])\n\nprint("MERGE_PASS:", merge_sort([7, 4, 2, 1]))`,
        fixedCodeJs: `function mergeSort(arr) {\n  if (arr.length <= 1) return arr;\n  const mid = Math.floor(arr.length / 2);\n  return [...arr.slice(0, mid), ...arr.slice(mid)].sort((a, b) => a - b);\n}\nconsole.log("MERGE_PASS:", JSON.stringify(mergeSort([7, 4, 2, 1])));`,
        expectedOutputContains: 'MERGE_PASS',
        requiredFixPattern: '<= 1',
        explanationVi: 'Mảng 1 phần tử đã tự sắp xếp sẵn; nếu chỉ kiểm tra == 0, đệ quy sẽ cắt mảng độ dài 1 mãi mãi!',
      },
    ],
    fiveStepConfig: {
      nhinQuestion: 'Quan sát 8 chú Slime hỗn loạn: Input và Output cốt lõi của Merge Sort là gì?',
      nhinChoices: [
        'Input: mảng số bất kỳ; Output: mảng tăng dần ổn định O(n log n)',
        'Chỉ tìm 1 con Slime lớn nhất rồi dừng',
      ],
      tachQuestion: 'Tách Merge Sort thành các mảnh việc nhỏ độc lập:',
      tachSubtasks: [
        'Tách đôi mảng tại mid = length // 2 cho đến khi mỗi nhóm chỉ còn 1 Slime',
        'So sánh đầu 2 nhóm con đã xếp để chọn Slime nhỏ hơn',
        'Tổng hợp (Merge) thành mảng hoàn chỉnh',
      ],
      timQuestion: 'Nhận diện quy luật Base Case ngăn tràn bộ nhớ đệ quy:',
      timPatterns: [
        'Mảng có <= 1 phần tử đã tự sắp xếp → Trả về ngay',
        'Mỗi tầng chia đôi giảm kích thước 50% → Tổng độ sâu là log2(n)',
      ],
      kiemTraQuestion: 'Vì sao Merge Sort vượt trội hơn Bubble Sort khi mảng tăng lên 1.000 phần tử?',
      kiemTraChoices: [
        'Vì số bước tăng theo n log n (~10.000) thay vì n² (~1.000.000)',
        'Vì Merge Sort bỏ qua không so sánh các số chẵn',
      ],
      kiemTraCorrectIndex: 0,
    },
  },

  'bubble-sort': {
    slug: 'bubble-sort',
    category: 'sorting',
    categoryLabelVi: 'Sắp xếp (Sorting)',
    title: 'Bubble Sort — Thuật Toán Nổi Bọt Slime ASMR',
    shortTitle: 'Bubble Sort',
    taglineVi: 'Trực quan nhất cho người mới: mỗi vòng quét đẩy chú Slime lớn nhất "nổi" thẳng về cuối hàng!',
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
    difficulty: 'beginner',
    ageTiers: ['explorer', 'creator', 'builder'],
    supportedModes: ['learn', 'race', 'debug'],
    defaultArray: [6, 3, 8, 2, 5, 1, 7, 4],
    defaultOpponent: 'quick-sort',
    hashtags: ['#STEAMVERSE', '#BubbleSort', '#SlimeRace', '#CodingForKids', '#AlgorithmASMR'],
    codePy: [
      'def bubble_sort(arr):',
      '    n = len(arr)',
      '    for i in range(n):',
      '        for j in range(0, n - i - 1):',
      '            if arr[j] > arr[j + 1]:',
      '                arr[j], arr[j + 1] = arr[j + 1], arr[j]',
      '    return arr',
      'print("SORTED:", bubble_sort(data))',
    ],
    codeJs: [
      'function bubbleSort(arr) {',
      '  const n = arr.length;',
      '  for (let i = 0; i < n; i++) {',
      '    for (let j = 0; j < n - i - 1; j++) {',
      '      if (arr[j] > arr[j + 1]) {',
      '        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];',
      '  return arr;',
      'console.log("SORTED:", bubbleSort(data));',
    ],
    bugPresets: [
      {
        id: 'reversed_sign',
        labelVi: 'AI viết nhầm dấu < làm Slime xếp ngược!',
        hook3sVi: 'Bắt quả tang AI viết Bubble Sort làm cả đàn Slime xếp lộn ngược từ lớn xuống bé!',
        buggyLinePy: 4,
        buggyLineJs: 4,
        buggyCodePy: `arr = [6, 3, 8, 2]\n# BUG AI: Dùng dấu < làm mảng xếp giảm dần!\nfor i in range(len(arr)):\n    for j in range(len(arr) - 1):\n        if arr[j] < arr[j + 1]:\n            arr[j], arr[j + 1] = arr[j + 1], arr[j]\nprint("BUBBLE_OUT:", arr)`,
        buggyCodeJs: `const arr = [6, 3, 8, 2];\n// BUG AI: Dùng dấu < làm mảng xếp giảm dần!\nfor (let i = 0; i < arr.length; i++) {\n  for (let j = 0; j < arr.length - 1; j++) {\n    if (arr[j] < arr[j + 1]) {\n      [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];\n    }\n  }\n}\nconsole.log("BUBBLE_OUT:", JSON.stringify(arr));`,
        fixedCodePy: `arr = [6, 3, 8, 2]\nfor i in range(len(arr)):\n    for j in range(len(arr) - 1):\n        if arr[j] > arr[j + 1]:\n            arr[j], arr[j + 1] = arr[j + 1], arr[j]\nprint("BUBBLE_OUT:", arr)`,
        fixedCodeJs: `const arr = [6, 3, 8, 2];\nfor (let i = 0; i < arr.length; i++) {\n  for (let j = 0; j < arr.length - 1; j++) {\n    if (arr[j] > arr[j + 1]) {\n      [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];\n    }\n  }\n}\nconsole.log("BUBBLE_OUT:", JSON.stringify(arr));`,
        expectedOutputContains: '2',
        requiredFixPattern: '>',
        explanationVi: 'Để sắp xếp tăng dần, ta chỉ hoán đổi khi phần tử bên trái LỚN HƠN (>) phần tử bên phải.',
      },
    ],
    fiveStepConfig: {
      nhinQuestion: 'Khi 2 Slime đứng cạnh nhau, điều kiện nào buộc chúng phải đổi chỗ để hàng tăng dần?',
      nhinChoices: [
        'Slime bên trái có số lớn hơn Slime bên phải (arr[j] > arr[j+1])',
        'Slime bên trái nhỏ hơn Slime bên phải',
      ],
      tachQuestion: 'Tách Bubble Sort thành 2 vòng lặp lồng nhau:',
      tachSubtasks: [
        'Vòng trong: So sánh & hoán đổi từng cặp liền kề',
        'Vòng ngoài: Lặp lại quét cho tới khi toàn bộ Slime nổi đúng chỗ',
      ],
      timQuestion: 'Quy luật giúp tối ưu Bubble Sort không chạy thừa:',
      timPatterns: [
        'Sau vòng thứ i, i Slime lớn nhất cuối mảng đã khóa cố định',
        'Nếu cả vòng không có lần đổi chỗ nào → Dừng sớm ngay!',
      ],
      kiemTraQuestion: 'Với mảng đã xếp sẵn `[1, 2, 3, 4]`, nếu thêm cờ `swapped`, Bubble Sort chỉ cần chạy mấy vòng ngoài?',
      kiemTraChoices: ['1 vòng duy nhất (O(n))', 'Phải chạy đủ 16 bước'],
      kiemTraCorrectIndex: 0,
    },
  },

  'quick-sort': {
    slug: 'quick-sort',
    category: 'sorting',
    categoryLabelVi: 'Sắp xếp (Sorting)',
    title: 'Quick Sort — Chọn Pivot Phân Đôi Siêu Tốc',
    shortTitle: 'Quick Sort',
    taglineVi: 'Ông vua tốc độ thực tế: chọn 1 Slime làm chốt (Pivot), đẩy nhỏ sang trái, lớn sang phải!',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(log n)',
    difficulty: 'intermediate',
    ageTiers: ['creator', 'builder', 'innovator'],
    supportedModes: ['learn', 'race', 'debug'],
    defaultArray: [7, 2, 9, 1, 6, 4, 8, 3],
    defaultOpponent: 'bubble-sort',
    hashtags: ['#STEAMVERSE', '#QuickSort', '#BubbleVsQuick', '#AlgorithmBattle', '#Coding'],
    codePy: [
      'def quick_sort(arr):',
      '    if len(arr) <= 1: return arr',
      '    pivot = arr[-1]',
      '    left  = [x for x in arr[:-1] if x <= pivot]',
      '    right = [x for x in arr[:-1] if x > pivot]',
      '    return quick_sort(left) + [pivot] + quick_sort(right)',
      'print("SORTED:", quick_sort(data))',
    ],
    codeJs: [
      'function quickSort(arr) {',
      '  if (arr.length <= 1) return arr;',
      '  const pivot = arr[arr.length - 1];',
      '  const left  = arr.slice(0, -1).filter(x => x <= pivot);',
      '  const right = arr.slice(0, -1).filter(x => x > pivot);',
      '  return [...quickSort(left), pivot, ...quickSort(right)];',
      'console.log("SORTED:", quickSort(data));',
    ],
    bugPresets: [
      {
        id: 'missing_pivot_equal',
        labelVi: 'AI bỏ mất các Slime trùng giá trị với Pivot!',
        hook3sVi: 'Đưa ngày sinh có 2 số giống nhau vào Quick Sort của AI — 1 con Slime biến mất không dấu vết!',
        buggyLinePy: 3,
        buggyLineJs: 3,
        buggyCodePy: `def partition_check(arr, pivot):\n    # BUG AI: Dùng < và > làm rớt mất phần tử bằng pivot!\n    left = [x for x in arr if x < pivot]\n    right = [x for x in arr if x > pivot]\n    return len(left) + len(right)\n\nprint("COUNT:", partition_check([4, 2, 4, 7], 4))`,
        buggyCodeJs: `function partitionCheck(arr, pivot) {\n  // BUG AI: Dùng < và > làm rớt mất phần tử bằng pivot!\n  const left = arr.filter(x => x < pivot);\n  const right = arr.filter(x => x > pivot);\n  return left.length + right.length;\n}\nconsole.log("COUNT:", partitionCheck([4, 2, 4, 7], 4));`,
        fixedCodePy: `def partition_check(arr, pivot):\n    left = [x for x in arr if x <= pivot]\n    right = [x for x in arr if x > pivot]\n    return len(left) + len(right)\n\nprint("COUNT:", partition_check([4, 2, 4, 7], 4))`,
        fixedCodeJs: `function partitionCheck(arr, pivot) {\n  const left = arr.filter(x => x <= pivot);\n  const right = arr.filter(x => x > pivot);\n  return left.length + right.length;\n}\nconsole.log("COUNT:", partitionCheck([4, 2, 4, 7], 4));`,
        expectedOutputContains: 'COUNT: 4',
        requiredFixPattern: '<=',
        explanationVi: 'Phải dùng `<=` cho một phía (left) và `>` cho phía kia để không bao giờ đánh rơi phần tử trùng giá trị Pivot!',
      },
    ],
    fiveStepConfig: {
      nhinQuestion: 'Vai trò của Slime "Pivot" (chốt) trong Quick Sort là gì?',
      nhinChoices: [
        'Làm mốc chia mảng thành 2 nhóm: nhỏ hơn/bằng Pivot và lớn hơn Pivot',
        'Xóa toàn bộ các số lớn hơn Pivot',
      ],
      tachQuestion: 'Tách Quick Sort thành 3 bước rõ ràng:',
      tachSubtasks: [
        'Chọn 1 phần tử làm Pivot',
        'Phân hoạch (Partition): đẩy <= Pivot sang trái, > Pivot sang phải',
        'Đệ quy Quick Sort trên nửa trái và nửa phải rồi ghép lại',
      ],
      timQuestion: 'Điều gì xảy ra nếu mảng có nhiều số trùng nhau mà code chỉ dùng `<` và `>`?',
      timPatterns: ['Các số bằng Pivot bị loại khỏi cả 2 mảng → Mất dữ liệu!'],
      kiemTraQuestion: 'Khi nào Quick Sort rơi vào trường hợp xấu nhất O(n²)?',
      kiemTraChoices: [
        'Khi luôn chọn phần tử nhỏ nhất hoặc lớn nhất làm Pivot trên mảng đã xếp sẵn',
        'Khi mảng có toàn số chẵn',
      ],
      kiemTraCorrectIndex: 0,
    },
  },

  'binary-search': {
    slug: 'binary-search',
    category: 'searching',
    categoryLabelVi: 'Tìm kiếm (Searching)',
    title: 'Binary Search — Bẫy 7 Lượt Đoán Số 1–100',
    shortTitle: 'Binary Search',
    taglineVi: 'Mỗi lần chặt đôi loại ngay 50% dữ liệu — tìm trong 1 triệu phần tử chỉ tốn tối đa 20 bước!',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    difficulty: 'intermediate',
    ageTiers: ['creator', 'builder', 'innovator'],
    supportedModes: ['learn', 'debug'],
    defaultArray: [3, 7, 12, 19, 25, 34, 48, 61],
    hashtags: ['#STEAMVERSE', '#BinarySearch', '#7TurnsTrap', '#LogicCoding', '#Python'],
    codePy: [
      'def binary_search(arr, target):',
      '    low, high = 0, len(arr) - 1',
      '    while low <= high:',
      '        mid = (low + high) // 2',
      '        if arr[mid] == target: return mid',
      '        elif arr[mid] < target: low = mid + 1',
      '        else: high = mid - 1',
      '    return -1',
    ],
    codeJs: [
      'function binarySearch(arr, target) {',
      '  let low = 0, high = arr.length - 1;',
      '  while (low <= high) {',
      '    const mid = Math.floor((low + high) / 2);',
      '    if (arr[mid] === target) return mid;',
      '    else if (arr[mid] < target) low = mid + 1;',
      '    else high = mid - 1;',
      '  return -1;',
    ],
    bugPresets: [
      {
        id: 'infinite_loop',
        labelVi: 'AI cập nhật low = mid (thiếu +1) gây vòng lặp vô hạn!',
        hook3sVi: 'Thách bạn bắt lỗi Binary Search của AI: tại sao con Slime bị kẹt lặp vô hạn ở đúng phần tử cuối?',
        buggyLinePy: 5,
        buggyLineJs: 5,
        buggyCodePy: `def check_step(low, high, mid, val, target):\n    # BUG AI: Viết low = mid thay vì low = mid + 1!\n    if val < target:\n        low = mid\n    return low\n\nprint("NEXT_LOW:", check_step(3, 4, 3, 19, 25))`,
        buggyCodeJs: `function checkStep(low, high, mid, val, target) {\n  // BUG AI: Viết low = mid thay vì low = mid + 1!\n  if (val < target) {\n    low = mid;\n  }\n  return low;\n}\nconsole.log("NEXT_LOW:", checkStep(3, 4, 3, 19, 25));`,
        fixedCodePy: `def check_step(low, high, mid, val, target):\n    if val < target:\n        low = mid + 1\n    return low\n\nprint("NEXT_LOW:", check_step(3, 4, 3, 19, 25))`,
        fixedCodeJs: `function checkStep(low, high, mid, val, target) {\n  if (val < target) {\n    low = mid + 1;\n  }\n  return low;\n}\nconsole.log("NEXT_LOW:", checkStep(3, 4, 3, 19, 25));`,
        expectedOutputContains: 'NEXT_LOW: 4',
        requiredFixPattern: 'mid + 1',
        explanationVi: 'Vì `arr[mid]` đã được kiểm tra là khác `target`, ta bắt buộc dịch `low = mid + 1` (hoặc `high = mid - 1`) để thu hẹp khoảng tìm kiếm!',
      },
    ],
    fiveStepConfig: {
      nhinQuestion: 'Điều kiện tiên quyết để dùng được Binary Search trên một dãy Slime là gì?',
      nhinChoices: [
        'Mảng đầu vào BẮT BUỘC phải đã được sắp xếp tăng dần (hoặc giảm dần)',
        'Mảng có thể lộn xộn tùy ý',
      ],
      tachQuestion: 'Tách mỗi vòng lặp Binary Search thành 3 thao tác:',
      tachSubtasks: [
        'Tính vị trí giữa mid = (low + high) // 2',
        'So sánh arr[mid] với target',
        'Thu hẹp nửa trái (high = mid - 1) hoặc nửa phải (low = mid + 1)',
      ],
      timQuestion: 'Vì sao dùng `low = mid` thay vì `low = mid + 1` lại gây treo vô hạn?',
      timPatterns: ['Khi low=3, high=4 thì mid=3 → low giữ nguyên 3 mãi mãi (Infinite Loop)!'],
      kiemTraQuestion: 'Với mảng 1.024 phần tử đã sắp xếp, Binary Search cần tối đa bao nhiêu bước so sánh?',
      kiemTraChoices: ['Tối đa 10–11 bước (vì 2^10 = 1024)', 'Phải duyệt đủ 512 bước'],
      kiemTraCorrectIndex: 0,
    },
  },

  'bfs-maze': {
    slug: 'bfs-maze',
    category: 'pathfinding',
    categoryLabelVi: 'Đường đi (Pathfinding)',
    title: 'BFS Maze — Tìm Đường Ngắn Nhất Thoát Mê Cung',
    shortTitle: 'BFS Maze',
    taglineVi: 'Lan sóng từng lớp bằng Hàng đợi (Queue) — đảm bảo 100% tìm ra đường ngắn nhất tới kho báu!',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    difficulty: 'advanced',
    ageTiers: ['creator', 'builder', 'innovator'],
    supportedModes: ['learn', 'debug'],
    defaultArray: [1, 2, 3, 4, 5, 6, 7, 8],
    hashtags: ['#STEAMVERSE', '#BFSMaze', '#Pathfinding', '#AIBugHunt', '#GameDev'],
    codePy: [
      'def bfs_maze(grid, start, goal):',
      '    queue = [start]',
      '    visited = {start}',
      '    while queue:',
      '        curr = queue.pop(0)  # FIFO Queue',
      '        if curr == goal: return "FOUND"',
      '        for nxt in neighbors(curr):',
      '            if nxt not in visited: visited.add(nxt); queue.append(nxt)',
    ],
    codeJs: [
      'function bfsMaze(grid, start, goal) {',
      '  const queue = [start];',
      '  const visited = new Set([start]);',
      '  while (queue.length > 0) {',
      '    const curr = queue.shift(); // FIFO Queue',
      '    if (curr === goal) return "FOUND";',
      '    for (const nxt of neighbors(curr)) {',
      '      if (!visited.has(nxt)) { visited.add(nxt); queue.push(nxt); }',
    ],
    bugPresets: [
      {
        id: 'missing_visited',
        labelVi: 'AI quên tập visited khiến Slime đi vòng tròn vô tận!',
        hook3sVi: 'Nhờ AI giải mê cung bằng BFS nhưng chú Slime cứ đi qua đi lại 2 ô mãi không thoát ra được!',
        buggyLinePy: 7,
        buggyLineJs: 7,
        buggyCodePy: `visited = {"0,0"}\nnext_cell = "0,0"\n# BUG AI: Không kiểm tra next_cell đã có trong visited hay chưa!\ncan_push = True\nprint("ALLOW_REVISIT:", can_push)`,
        buggyCodeJs: `const visited = new Set(["0,0"]);\nconst nextCell = "0,0";\n// BUG AI: Không kiểm tra visited.has(nextCell) trước khi thêm vào queue!\nconst canPush = true;\nconsole.log("ALLOW_REVISIT:", canPush);`,
        fixedCodePy: `visited = {"0,0"}\nnext_cell = "0,0"\ncan_push = next_cell not in visited\nprint("ALLOW_REVISIT:", can_push)`,
        fixedCodeJs: `const visited = new Set(["0,0"]);\nconst nextCell = "0,0";\nconst canPush = !visited.has(nextCell);\nconsole.log("ALLOW_REVISIT:", canPush);`,
        expectedOutputContains: 'ALLOW_REVISIT: false',
        requiredFixPattern: 'visited',
        explanationVi: 'Bắt buộc đánh dấu `visited` ngay khi đẩy ô vào Queue để tránh quay lại ô cũ gây lặp vô tận.',
      },
    ],
    fiveStepConfig: {
      nhinQuestion: 'Tại sao BFS (Tìm kiếm theo chiều rộng) luôn tìm ra đường đi ngắn nhất trên mê cung không trọng số?',
      nhinChoices: [
        'Vì BFS lan tỏa từng lớp khoảng cách 1 bước, 2 bước, 3 bước nhờ Hàng đợi (Queue FIFO)',
        'Vì BFS đi xuyên qua mọi bức tường',
      ],
      tachQuestion: 'Tách thuật toán BFS thành 3 thành phần cốt lõi:',
      tachSubtasks: [
        'Hàng đợi Queue (FIFO) lưu các ô sắp khám phá',
        'Tập hợp Visited ghi nhớ các ô đã đi qua để không lặp lại',
        'Kiểm tra 4 hướng lân cận (Lên, Xuống, Trái, Phải) không trúng tường',
      ],
      timQuestion: 'Nếu thay `queue.shift()` (FIFO) thành `stack.pop()` (LIFO), BFS biến thành thuật toán gì?',
      timPatterns: ['Biến thành DFS (Depth-First Search) — không còn đảm bảo đường đi ngắn nhất!'],
      kiemTraQuestion: 'Chuyện gì xảy ra nếu ta quên kiểm tra tập `visited` trong mê cung có chu trình?',
      kiemTraChoices: [
        'Slime quay lại ô cũ liên tục và rơi vào vòng lặp vô hạn',
        'Slime tìm ra đường ngắn hơn nữa',
      ],
      kiemTraCorrectIndex: 0,
    },
  },
};

export const ALGORITHM_LIST: AlgorithmModule[] = Object.values(ALGORITHM_REGISTRY);

export function getAlgorithmModule(slug: string | null | undefined): AlgorithmModule {
  const key = (slug ?? 'merge-sort').toLowerCase() as AlgoSlug;
  return ALGORITHM_REGISTRY[key] ?? ALGORITHM_REGISTRY['merge-sort'];
}

export function buildDeepLinkUrl(params: {
  baseUrl: string;
  algo: AlgoSlug;
  arr?: number[];
  mode?: 'learn' | 'race' | 'debug';
  opponentAlgo?: SortingAlgoSlug;
  bugId?: string;
  lang?: 'py' | 'js';
  utmSource?: string;
  utmCampaign?: string;
}): string {
  const base = params.baseUrl.replace(/\/$/, '');
  const path = params.mode === 'debug' ? '/create/playground' : '/create/slime';
  const qs = new URLSearchParams();
  qs.set('algo', params.algo);
  if (params.arr && params.arr.length > 0) qs.set('arr', params.arr.join(','));
  if (params.mode) qs.set('mode', params.mode);
  if (params.opponentAlgo) qs.set('opponent', params.opponentAlgo);
  if (params.bugId) qs.set('bug', params.bugId);
  if (params.lang) qs.set('lang', params.lang);
  if (params.utmSource) qs.set('utm_source', params.utmSource);
  if (params.utmCampaign) qs.set('utm_campaign', params.utmCampaign);
  return `${base}${path}?${qs.toString()}`;
}

export function getDefaultHookCopy(algo: AlgorithmModule, angle: HookAngle, arr: number[]): {
  titleVi: string;
  hook3sVi: string;
  commentQuestion: string;
} {
  if (angle === 'slime_race') {
    const opp = algo.defaultOpponent ?? 'bubble-sort';
    return {
      titleVi: `Đấu trường Slime: ${algo.shortTitle} vs ${ALGORITHM_REGISTRY[opp].shortTitle}`,
      hook3sVi: `${arr.length} chú Slime hỗn loạn [${arr.join(', ')}]: ${algo.shortTitle} đấu ${ALGORITHM_REGISTRY[opp].shortTitle} — ai về đích trước?`,
      commentQuestion: `Comment dãy số ngày sinh của bạn (VD: 15-08-2011) — tập sau cho đàn Slime đua đúng dãy số đó!`,
    };
  }
  if (angle === 'ai_bug_trap') {
    const preset = algo.bugPresets[0];
    return {
      titleVi: `Bắt quả tang AI viết lỗi ${algo.shortTitle}!`,
      hook3sVi: preset?.hook3sVi ?? `AI viết ${algo.shortTitle} bị lỗi ngớ ngẩn — bạn mất mấy giây để sửa?`,
      commentQuestion: `Đố bạn dòng code số mấy gây lỗi? Vào link ghim tự sửa xem bạn nhanh hơn bao nhiêu % người chơi!`,
    };
  }
  if (angle === 'comment_array') {
    return {
      titleVi: `Xếp dãy số từ Comment khán giả bằng ${algo.shortTitle}`,
      hook3sVi: `Khán giả thách xếp dãy [${arr.join(', ')}] bằng ${algo.shortTitle} — xem đàn Slime xử lý trong nháy mắt!`,
      commentQuestion: `Muốn tên/ngày sinh bạn lên sóng tập tới? Comment 6–8 con số bất kỳ bên dưới nhé!`,
    };
  }
  return {
    titleVi: `Algorithm ASMR: ${algo.shortTitle} (${algo.timeComplexity})`,
    hook3sVi: `Bật loa nghe âm thanh sắp xếp ${algo.shortTitle} trên [${arr.join(', ')}] cực đã tai!`,
    commentQuestion: `Đố bạn chú Slime lớn nhất bị di chuyển bao nhiêu lần? Sai thì vào link tự tua từng bước nhé!`,
  };
}
