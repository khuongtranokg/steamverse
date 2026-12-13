import { AgeTier, SkillTag } from '@steamverse/shared';
import { SlimeAlgorithmId } from './slimeVisualizer.js';
import { VisualBlock } from './visualBlockMapper.js';

export type AlgorithmCategory =
  | 'logic_foundation'
  | 'sorting_searching'
  | 'game_data_structures'
  | 'ai_sdlc_pro';

export type SocialCaptureTarget = 'slime' | 'playground';

export interface AlgorithmTestCase {
  id: string;
  titleVi: string;
  assertionHint: string;
  expectedOutputContains?: string;
  requiredCodePattern?: string;
  forbiddenCodePattern?: string;
}

export interface FiveStepPrompts {
  nhinQuestion: string;
  nhinQuickChoices: string[];
  tachQuestion: string;
  tachSubtasks: string[];
  timQuestion: string;
  timPatterns: string[];
  kiemTraQuestion: string;
}

export interface AlgorithmLesson {
  id: string;
  slug: string;
  category: AlgorithmCategory;
  categoryLabelVi: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  timeComplexity: string;
  title: string;
  ageTiers: AgeTier[];
  logicConcept: string;
  hook3s: string;
  captureTarget: SocialCaptureTarget;
  slimeAlgo?: SlimeAlgorithmId;
  socialHashtags: string[];
  starterBlocks: VisualBlock[];
  starterCodePy: string;
  starterCodeJs: string;
  solutionCodePy: string;
  solutionCodeJs: string;
  bugLabel: string;
  testCases: AlgorithmTestCase[];
  fiveStepPrompts: FiveStepPrompts;
  videoChapters: Array<{ time: string; step: string; label: string }>;
  xpReward: number;
  primarySkill: SkillTag;
}

export const ALGORITHM_CATEGORY_LABELS: Record<AlgorithmCategory, string> = {
  logic_foundation: 'Nền tảng Tư duy Logic',
  sorting_searching: 'Thuật toán Sắp xếp & Tìm kiếm',
  game_data_structures: 'Game, Vật lý & Cấu trúc dữ liệu',
  ai_sdlc_pro: 'AI, Controlled Vibe & SDLC (14+/18+)',
};

/**
 * Evergreen Algorithm & 5-Step Computational Thinking Catalog (replaces day-based backlog).
 * Powers Learning Hub, 5-Step Playground, Slime Visualizer, and the Google Drive -> Colab -> n8n Social Video Factory.
 */
export const ALGORITHM_CATALOG: AlgorithmLesson[] = [
  {
    id: 'algo-merge-sort-slime',
    slug: 'merge-sort-slime',
    category: 'sorting_searching',
    categoryLabelVi: ALGORITHM_CATEGORY_LABELS.sorting_searching,
    difficulty: 'intermediate',
    timeComplexity: 'O(n log n)',
    title: 'Merge Sort — Thuật toán Chia để Trị bằng Đội quân Slime',
    ageTiers: ['creator', 'builder', 'innovator'],
    logicConcept: 'Chia để trị (Divide & Conquer) & Đệ quy',
    hook3s: 'Làm sao sắp xếp 8 chú Slime hỗn loạn nhanh gấp nhiều lần cách đổi chỗ từng cặp?',
    captureTarget: 'slime',
    slimeAlgo: 'merge_sort',
    socialHashtags: ['#STEAMVERSE', '#MergeSort', '#ThuatToan', '#TuDuyLapTrinh', '#Python', '#JavaScript'],
    bugLabel: 'missing_base_case_merge_sort',
    starterBlocks: [
      { id: 'ms1', type: 'if_obstacle', labelVi: 'Nếu mảng <= 1 phần tử → Trả về ngay' },
      { id: 'ms2', type: 'repeat_n', labelVi: 'Tách đôi mảng & Tổng hợp (Merge)', param: 2 },
      { id: 'ms3', type: 'print_message', labelVi: 'In mảng đã sắp xếp', param: '[1, 2, 3, 4]' },
    ],
    starterCodePy: `# Thuật toán Merge Sort (Chia để trị)\ndef merge_sort(arr):\n    # BUG: Thiếu điều kiện dừng base case (len(arr) <= 1)!\n    mid = len(arr) // 2\n    left = sorted(arr[:mid])\n    right = sorted(arr[mid:])\n    return sorted(left + right)\n\nprint("SORTED:", merge_sort([7, 4, 2, 1]))`,
    starterCodeJs: `// Thuật toán Merge Sort (Chia để trị)\nfunction mergeSort(arr) {\n  // BUG: Thiếu điều kiện dừng base case (arr.length <= 1)!\n  const mid = Math.floor(arr.length / 2);\n  const left = arr.slice(0, mid).sort((a, b) => a - b);\n  const right = arr.slice(mid).sort((a, b) => a - b);\n  return [...left, ...right].sort((a, b) => a - b);\n}\nconsole.log("SORTED:", JSON.stringify(mergeSort([7, 4, 2, 1])));`,
    solutionCodePy: `def merge_sort(arr):\n    if len(arr) <= 1:\n        return arr\n    mid = len(arr) // 2\n    left = sorted(arr[:mid])\n    right = sorted(arr[mid:])\n    return sorted(left + right)\n\nprint("SORTED:", merge_sort([7, 4, 2, 1]))`,
    solutionCodeJs: `function mergeSort(arr) {\n  if (arr.length <= 1) return arr;\n  const mid = Math.floor(arr.length / 2);\n  const left = arr.slice(0, mid).sort((a, b) => a - b);\n  const right = arr.slice(mid).sort((a, b) => a - b);\n  return [...left, ...right].sort((a, b) => a - b);\n}\nconsole.log("SORTED:", JSON.stringify(mergeSort([7, 4, 2, 1])));`,
    testCases: [
      {
        id: 't1',
        titleVi: 'Kết quả đầu ra in SORTED với mảng tăng dần',
        assertionHint: 'Giữ nguyên đầu ra SORTED và thêm điều kiện dừng `<= 1`.',
        expectedOutputContains: 'SORTED',
      },
      {
        id: 't2',
        titleVi: 'Có điều kiện dừng base case <= 1 tránh đệ quy vô hạn',
        assertionHint: 'Thêm câu lệnh kiểm tra `<= 1` ở đầu hàm.',
        requiredCodePattern: '<= 1',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: 'NHÌN tổng quát: Input là mảng hỗn loạn, Output cần đạt của Merge Sort là gì?',
      nhinQuickChoices: [
        'Sắp xếp mảng số tăng dần ổn định với độ phức tạp O(n log n)',
        'Xáo trộn ngẫu nhiên các phần tử trong mảng',
      ],
      tachQuestion: 'TÁCH bài toán Merge Sort thành các mảnh nhỏ:',
      tachSubtasks: [
        'Tách đôi mảng tại vị trí mid = length // 2',
        'Đệ quy sắp xếp từng nửa nhỏ tới khi chỉ còn 1 phần tử',
        'Tổng hợp (Merge) 2 mảng con đã xếp thành 1 mảng tăng dần',
      ],
      timQuestion: 'TÌM quy luật cốt lõi giúp Merge Sort không bị lặp vô hạn:',
      timPatterns: [
        'Base case: Mảng có 0 hoặc 1 phần tử đã tự sắp xếp sẵn',
        'Khi ghép 2 mảng đã xếp, chỉ cần so sánh 2 phần tử đầu mỗi mảng',
      ],
      kiemTraQuestion: 'Vì sao Merge Sort giữ được O(n log n) ngay cả khi mảng đầu vào đang xếp ngược hoàn toàn?',
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: '01. NHÌN — Hook 3s: Đội quân 8 Slime hỗn loạn' },
      { time: '00:10', step: 'tach', label: '02. TÁCH — Chia đôi mảng liên tục trong ngoặc [ ]' },
      { time: '00:24', step: 'tim', label: '03. TÌM — Quy luật so sánh đầu nhóm & Base Case' },
      { time: '00:36', step: 'tong_hop_viet', label: '04. TỔNG HỢP & VIẾT — Ghép mảng Python / JS' },
      { time: '00:48', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Thử tự sửa Bug tại STEAMVERSE' },
    ],
    xpReward: 80,
    primarySkill: 'tach',
  },
  {
    id: 'algo-bubble-sort-slime',
    slug: 'bubble-sort-slime',
    category: 'sorting_searching',
    categoryLabelVi: ALGORITHM_CATEGORY_LABELS.sorting_searching,
    difficulty: 'beginner',
    timeComplexity: 'O(n²)',
    title: 'Bubble Sort — Thuật toán Nổi Bọt Trực Quan',
    ageTiers: ['explorer', 'creator', 'builder'],
    logicConcept: 'Vòng lặp lồng nhau & Hoán đổi (Swap)',
    hook3s: 'Tại sao Slime nặng nhất luôn tự "nổi" về cuối hàng sau mỗi vòng quét?',
    captureTarget: 'slime',
    slimeAlgo: 'bubble_sort',
    socialHashtags: ['#STEAMVERSE', '#BubbleSort', '#ThuatToan', '#HocLapTrinh', '#SlimeCode'],
    bugLabel: 'wrong_swap_comparison',
    starterBlocks: [
      { id: 'bs1', type: 'repeat_n', labelVi: 'Quét từng cặp Slime liền kề', param: 5 },
      { id: 'bs2', type: 'if_obstacle', labelVi: 'Nếu bên trái > bên phải → Hoán đổi' },
      { id: 'bs3', type: 'print_message', labelVi: 'In hàng Slime sau khi nổi bọt', param: 'BUBBLE_OK' },
    ],
    starterCodePy: `# Thuật toán Bubble Sort\narr = [6, 3, 8, 2]\n# BUG: Đổi dấu < thành > để sắp xếp tăng dần!\nfor i in range(len(arr)):\n    for j in range(len(arr) - 1):\n        if arr[j] < arr[j + 1]:\n            arr[j], arr[j + 1] = arr[j + 1], arr[j]\nprint("RESULT:", arr)`,
    starterCodeJs: `// Thuật toán Bubble Sort\nconst arr = [6, 3, 8, 2];\n// BUG: Đổi dấu < thành > để sắp xếp tăng dần!\nfor (let i = 0; i < arr.length; i++) {\n  for (let j = 0; j < arr.length - 1; j++) {\n    if (arr[j] < arr[j + 1]) {\n      [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];\n    }\n  }\n}\nconsole.log("RESULT:", JSON.stringify(arr));`,
    solutionCodePy: `arr = [6, 3, 8, 2]\nfor i in range(len(arr)):\n    for j in range(len(arr) - 1):\n        if arr[j] > arr[j + 1]:\n            arr[j], arr[j + 1] = arr[j + 1], arr[j]\nprint("RESULT:", arr)`,
    solutionCodeJs: `const arr = [6, 3, 8, 2];\nfor (let i = 0; i < arr.length; i++) {\n  for (let j = 0; j < arr.length - 1; j++) {\n    if (arr[j] > arr[j + 1]) {\n      [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];\n    }\n  }\n}\nconsole.log("RESULT:", JSON.stringify(arr));`,
    testCases: [
      {
        id: 't1',
        titleVi: 'Mảng sau khi nổi bọt phải tăng dần [2, 3, 6, 8]',
        assertionHint: 'Đổi dấu so sánh `<` thành `>` để đưa số lớn hơn sang phải.',
        expectedOutputContains: '2',
        requiredCodePattern: '>',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: 'Quan sát 2 phần tử đứng cạnh nhau: khi nào cần hoán đổi để dãy tăng dần?',
      nhinQuickChoices: [
        'Khi số đứng trước lớn hơn số đứng sau (arr[j] > arr[j+1])',
        'Khi số đứng trước nhỏ hơn số đứng sau',
      ],
      tachQuestion: 'Tách Bubble Sort thành 2 vòng lặp rõ ràng:',
      tachSubtasks: [
        'Vòng trong: So sánh và đổi chỗ từng cặp liền kề',
        'Vòng ngoài: Lặp lại quá trình quét cho tới khi toàn mảng đã xếp đúng',
      ],
      timQuestion: 'Nhận diện quy luật tối ưu của Bubble Sort:',
      timPatterns: [
        'Sau mỗi vòng quét thứ i, i phần tử cuối đã đứng đúng vị trí',
        'Nếu một vòng không có hoán đổi nào → Dừng sớm để tiết kiệm bước!',
      ],
      kiemTraQuestion: 'Nếu mảng đầu vào đã sắp xếp sẵn `[1, 2, 3, 4]`, làm sao cải tiến Bubble Sort để chỉ chạy 1 vòng?',
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: '01. NHÌN — Hook 3s: Tại sao gọi là Nổi Bọt?' },
      { time: '00:12', step: 'tach', label: '02. TÁCH — Vòng so sánh từng cặp liền kề' },
      { time: '00:25', step: 'tim', label: '03. TÌM — Dấu > vs < gây xếp ngược mảng!' },
      { time: '00:38', step: 'tong_hop_viet', label: '04. VIẾT — Hoán đổi 1 dòng Python & JS' },
      { time: '00:50', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Cải tiến dừng sớm' },
    ],
    xpReward: 60,
    primarySkill: 'tim',
  },
  {
    id: 'algo-binary-search-guess',
    slug: 'binary-search-guess',
    category: 'sorting_searching',
    categoryLabelVi: ALGORITHM_CATEGORY_LABELS.sorting_searching,
    difficulty: 'intermediate',
    timeComplexity: 'O(log n)',
    title: 'Binary Search — Đoán Số 1–100 Chỉ Trong 7 Lượt',
    ageTiers: ['creator', 'builder', 'innovator'],
    logicConcept: 'Tìm kiếm Nhị phân (Binary Search) & Điều kiện biên',
    hook3s: 'Nghĩ 1 số từ 1–100, máy tính đoán trúng 100% trong tối đa 7 câu hỏi bằng cách nào?',
    captureTarget: 'playground',
    socialHashtags: ['#STEAMVERSE', '#BinarySearch', '#TimKiemNhiPhan', '#LogicCoding', '#STEM'],
    bugLabel: 'missing_max_attempts_guard',
    starterBlocks: [
      { id: 'b1', type: 'repeat_n', labelVi: 'Lặp tối đa 7 lượt đoán', param: 7 },
      { id: 'b2', type: 'if_obstacle', labelVi: 'Kiểm tra đoán đúng / lớn hơn / nhỏ hơn' },
      { id: 'b3', type: 'print_message', labelVi: 'Báo kết quả Thắng / Thua', param: 'GAME_OVER' },
    ],
    starterCodePy: `# Thuật toán Binary Search — Đoán số 1..100 (Tối đa 7 lượt)\ndef check_guess(guess, secret, tries):\n    if guess == secret:\n        return "WIN"\n    # BUG: Thiếu kiểm tra hết 7 lượt (tries >= 7)!\n    return "HIGHER" if guess < secret else "LOWER"\n\nprint(check_guess(40, 73, 7))`,
    starterCodeJs: `// Thuật toán Binary Search — Đoán số 1..100 (Tối đa 7 lượt)\nfunction checkGuess(guess, secret, tries) {\n  if (guess === secret) return "WIN";\n  // BUG: Thiếu kiểm tra hết 7 lượt (tries >= 7)!\n  return guess < secret ? "HIGHER" : "LOWER";\n}\nconsole.log(checkGuess(40, 73, 7));`,
    solutionCodePy: `def check_guess(guess, secret, tries):\n    if guess == secret:\n        return "WIN"\n    if tries >= 7:\n        return "GAME_OVER"\n    return "HIGHER" if guess < secret else "LOWER"\n\nprint(check_guess(40, 73, 7))`,
    solutionCodeJs: `function checkGuess(guess, secret, tries) {\n  if (guess === secret) return "WIN";\n  if (tries >= 7) return "GAME_OVER";\n  return guess < secret ? "HIGHER" : "LOWER";\n}\nconsole.log(checkGuess(40, 73, 7));`,
    testCases: [
      {
        id: 't1',
        titleVi: 'Hết 7 lượt mà vẫn đoán sai phải trả về GAME_OVER',
        assertionHint: 'Thêm điều kiện `if tries >= 7` trước khi trả về HIGHER/LOWER.',
        expectedOutputContains: 'GAME_OVER',
      },
      {
        id: 't2',
        titleVi: 'Kiểm tra điều kiện biên tries >= 7',
        assertionHint: 'Mã nguồn có kiểm tra `tries >= 7`.',
        requiredCodePattern: 'tries >= 7',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: 'Xác định Input/Output của thuật toán đoán số 1–100 trong 7 lượt:',
      nhinQuickChoices: [
        'Input: số đoán + số lượt; Output: WIN / GAME_OVER / gợi ý lớn hơn - nhỏ hơn',
        'Chỉ in ra số ngẫu nhiên không cần so sánh',
      ],
      tachQuestion: 'Tách bài toán thành 3 nhiệm vụ độc lập:',
      tachSubtasks: [
        'Sinh số bí mật trong đoạn 1..100',
        'Đếm số lượt đoán và kiểm tra điều kiện thắng/thua',
        'Gợi ý số lớn hơn hoặc nhỏ hơn để loại bỏ 50% phạm vi mỗi lần',
      ],
      timQuestion: 'Nhận diện quy luật Tìm kiếm nhị phân (Binary Search):',
      timPatterns: [
        'Mỗi lần chọn số ở giữa loại ngay 50% khả năng (2^7 = 128 > 100)',
        'Điều kiện dừng kép: guess == secret HOẶC tries >= 7',
      ],
      kiemTraQuestion: 'Nếu mở rộng khoảng số lên 1–1000, ta cần tối đa bao nhiêu lượt đoán nhị phân?',
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: '01. NHÌN — Đoán 1-100 chỉ trong 7 lượt?' },
      { time: '00:14', step: 'tach', label: '02. TÁCH — 3 mảnh logic của thuật toán' },
      { time: '00:26', step: 'tim', label: '03. TÌM — Quy luật chia đôi 2^7 = 128' },
      { time: '00:40', step: 'tong_hop_viet', label: '04. VIẾT — Vá bug giới hạn 7 lượt' },
      { time: '00:52', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Thử tình huống biên' },
    ],
    xpReward: 75,
    primarySkill: 'tim',
  },
  {
    id: 'algo-sequence-maze',
    slug: 'sequence-maze',
    category: 'logic_foundation',
    categoryLabelVi: ALGORITHM_CATEGORY_LABELS.logic_foundation,
    difficulty: 'beginner',
    timeComplexity: 'O(n)',
    title: 'Tư Duy Tuần Tự (Sequence) — Mê Cung Tìm Kho Báu',
    ageTiers: ['explorer', 'creator'],
    logicConcept: 'Tư duy Tuần tự (Sequence)',
    hook3s: 'Robot đâm đầu vào tường chỉ vì sai thứ tự đúng 1 lệnh!',
    captureTarget: 'playground',
    socialHashtags: ['#STEAMVERSE', '#TuDuyTuanTu', '#CodingForKids', '#Scratch', '#Logic'],
    bugLabel: 'wrong_sequence_order',
    starterBlocks: [
      { id: 'b1', type: 'move_forward', labelVi: 'Đi thẳng 1 bước', param: 1 },
      { id: 'b2', type: 'move_forward', labelVi: 'Đi thẳng 1 bước (ĐÂM TƯỜNG!)', param: 1 },
      { id: 'b3', type: 'turn_right', labelVi: 'Rẽ phải 90°' },
    ],
    starterCodePy: `# Thuật toán Tuần tự: Mê cung tìm kho báu\n# BUG: Robot đi thẳng 2 bước liên tiếp nên đâm vào tường!\nsteps = ["forward", "forward", "right", "forward"]\nif steps[1] == "forward":\n    print("CRASH: Robot đâm vào tường!")\nelse:\n    print("SUCCESS: Tìm thấy kho báu!")`,
    starterCodeJs: `// Thuật toán Tuần tự: Mê cung tìm kho báu\n// BUG: Robot đi thẳng 2 bước liên tiếp nên đâm vào tường!\nconst steps = ["forward", "forward", "right", "forward"];\nif (steps[1] === "forward") {\n  console.log("CRASH: Robot đâm vào tường!");\n} else {\n  console.log("SUCCESS: Tìm thấy kho báu!");\n}`,
    solutionCodePy: `steps = ["forward", "right", "forward", "forward"]\nif steps[1] == "forward":\n    print("CRASH: Robot đâm vào tường!")\nelse:\n    print("SUCCESS: Tìm thấy kho báu!")`,
    solutionCodeJs: `const steps = ["forward", "right", "forward", "forward"];\nif (steps[1] === "forward") {\n  console.log("CRASH: Robot đâm vào tường!");\n} else {\n  console.log("SUCCESS: Tìm thấy kho báu!");\n}`,
    testCases: [
      {
        id: 't1',
        titleVi: 'Robot tránh được tường và in SUCCESS',
        assertionHint: 'Đổi thứ tự bước thứ 2 thành "right" trước khi đi tiếp.',
        expectedOutputContains: 'SUCCESS',
      },
      {
        id: 't2',
        titleVi: 'Không còn cảnh báo CRASH',
        assertionHint: 'Đầu ra không chứa chữ CRASH.',
        forbiddenCodePattern: 'CRASH',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: 'Quan sát mê cung: Robot cần đi tới đâu và vật cản nằm ở bước thứ mấy?',
      nhinQuickChoices: [
        'Đưa Robot tới kho báu mà không đâm tường ở bước 2',
        'Cho Robot đứng yên tại chỗ',
      ],
      tachQuestion: 'Tách đường đi thành các lệnh nhỏ theo đúng trình tự:',
      tachSubtasks: ['Bước 1: Đi thẳng 1 ô', 'Bước 2: Rẽ phải tránh tường', 'Bước 3: Đi thẳng lấy kho báu'],
      timQuestion: 'Nhận diện quy luật quan trọng nhất của Tư duy tuần tự:',
      timPatterns: ['Thứ tự câu lệnh quyết định kết quả chạy', 'Đổi vị trí 1 lệnh sẽ đổi hoàn toàn hướng đi'],
      kiemTraQuestion: 'Nếu trước mặt có thêm 1 bức tường nữa, bạn sẽ đặt lệnh Rẽ ở trước hay sau lệnh Đi thẳng?',
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: '01. NHÌN — Hook 3s: Robot đâm tường' },
      { time: '00:12', step: 'tach', label: '02. TÁCH — Chia lộ trình từng bước' },
      { time: '00:24', step: 'tim', label: '03. TÌM — Quy luật thứ tự tuần tự' },
      { time: '00:35', step: 'tong_hop_viet', label: '04. VIẾT — Sửa lệnh trên Playground' },
      { time: '00:48', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Chạy đạt kho báu' },
    ],
    xpReward: 50,
    primarySkill: 'nhin',
  },
  {
    id: 'algo-conditional-bomb',
    slug: 'conditional-bomb',
    category: 'logic_foundation',
    categoryLabelVi: ALGORITHM_CATEGORY_LABELS.logic_foundation,
    difficulty: 'beginner',
    timeComplexity: 'O(1)',
    title: 'Điều Kiện Nếu–Thì (If–Else) — Bấm Nút Né Bom',
    ageTiers: ['explorer', 'creator'],
    logicConcept: 'Rẽ nhánh Điều kiện (If–Else)',
    hook3s: 'Chạm bom rồi mà nhân vật vẫn bất tử đi khắp màn hình vì thiếu đúng 1 câu Nếu–Thì!',
    captureTarget: 'playground',
    socialHashtags: ['#STEAMVERSE', '#IfElse', '#DieuKien', '#GameDevKids'],
    bugLabel: 'missing_if_else_branch',
    starterBlocks: [
      { id: 'cb1', type: 'if_obstacle', labelVi: 'Nếu chạm bom → Giảm tim & báo BOOM' },
      { id: 'cb2', type: 'print_message', labelVi: 'Ngược lại → Tiếp tục an toàn', param: 'SAFE' },
    ],
    starterCodePy: `# Thuật toán Rẽ nhánh Nếu–Thì\ntouched_bomb = True\n# BUG: Chưa kiểm tra điều kiện touched_bomb!\nprint("SAFE: Đi tiếp bình thường")`,
    starterCodeJs: `// Thuật toán Rẽ nhánh Nếu–Thì\nconst touchedBomb = true;\n// BUG: Chưa kiểm tra điều kiện touchedBomb!\nconsole.log("SAFE: Đi tiếp bình thường");`,
    solutionCodePy: `touched_bomb = True\nif touched_bomb:\n    print("BOOM: Mất 1 tim!")\nelse:\n    print("SAFE: Đi tiếp bình thường")`,
    solutionCodeJs: `const touchedBomb = true;\nif (touchedBomb) {\n  console.log("BOOM: Mất 1 tim!");\n} else {\n  console.log("SAFE: Đi tiếp bình thường");\n}`,
    testCases: [
      {
        id: 't1',
        titleVi: 'Khi chạm bom (true) phải kích hoạt trạng thái BOOM',
        assertionHint: 'Thêm câu lệnh `if` kiểm tra biến chạm bom để in `BOOM`.',
        expectedOutputContains: 'BOOM',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: 'Nhìn lỗi game: chuyện gì đang xảy ra sai khi nhân vật chạm bom?',
      nhinQuickChoices: [
        'Nhân vật chạm bom nhưng game không nổ và không trừ tim',
        'Nhân vật di chuyển quá nhanh',
      ],
      tachQuestion: 'Tách 2 tình huống có thể xảy ra:',
      tachSubtasks: ['Tình huống 1: Đang chạm bom → Nổ BOOM', 'Tình huống 2: Không chạm bom → An toàn SAFE'],
      timQuestion: 'Quy luật rẽ nhánh Nếu–Thì hoạt động thế nào?',
      timPatterns: ['Chỉ 1 trong 2 nhánh (if hoặc else) chạy ở mỗi thời điểm'],
      kiemTraQuestion: 'Nếu nhân vật có 3 trái tim, cần thêm điều kiện gì khi số tim bằng 0?',
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: '01. NHÌN — Chạm bom nhưng game không nổ!' },
      { time: '00:15', step: 'tach', label: '02. TÁCH — 2 trạng thái Chạm / Không chạm' },
      { time: '00:28', step: 'tim', label: '03. TÌM — Quy luật rẽ nhánh Nếu–Thì' },
      { time: '00:40', step: 'tong_hop_viet', label: '04. VIẾT — Thêm nhánh if/else' },
      { time: '00:52', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Thử đủ 2 nhánh' },
    ],
    xpReward: 50,
    primarySkill: 'tim',
  },
  {
    id: 'algo-loop-automation',
    slug: 'loop-automation',
    category: 'logic_foundation',
    categoryLabelVi: ALGORITHM_CATEGORY_LABELS.logic_foundation,
    difficulty: 'beginner',
    timeComplexity: 'O(n)',
    title: 'Vòng Lặp (Loop) — Tự Động Hóa Hành Động Lặp Lại',
    ageTiers: ['explorer', 'creator'],
    logicConcept: 'Vòng lặp (For / While Loop) & Điều kiện dừng',
    hook3s: 'Bấm phím 20 lần mỏi tay vs 1 khối Vòng Lặp gọn trong 3 dòng code!',
    captureTarget: 'playground',
    socialHashtags: ['#STEAMVERSE', '#Loop', '#VongLap', '#Automation'],
    bugLabel: 'manual_repetition_bug',
    starterBlocks: [
      { id: 'lp1', type: 'repeat_n', labelVi: 'Lặp lại 5 lần thu thập sao', param: 5 },
      { id: 'lp2', type: 'change_score', labelVi: 'Cộng +10 điểm mỗi lần', param: 10 },
    ],
    starterCodePy: `# Thuật toán Vòng Lặp\nscore = 0\n# BUG: Mới cộng 1 lần, hãy dùng vòng lặp 5 lần để đạt 50 điểm!\nscore += 10\nprint("TOTAL_SCORE:", score)`,
    starterCodeJs: `// Thuật toán Vòng Lặp\nlet score = 0;\n// BUG: Mới cộng 1 lần, hãy dùng vòng lặp 5 lần để đạt 50 điểm!\nscore += 10;\nconsole.log("TOTAL_SCORE:", score);`,
    solutionCodePy: `score = 0\nfor i in [1, 2, 3, 4, 5]:\n    score += 10\nprint("TOTAL_SCORE:", score)`,
    solutionCodeJs: `let score = 0;\nfor (let i = 0; i < 5; i++) {\n  score += 10;\n}\nconsole.log("TOTAL_SCORE:", score);`,
    testCases: [
      {
        id: 't1',
        titleVi: 'Tổng điểm sau vòng lặp 5 lần phải bằng TOTAL_SCORE: 50',
        assertionHint: 'Dùng vòng lặp `for` lặp 5 lần phép cộng `score += 10`.',
        expectedOutputContains: 'TOTAL_SCORE: 50',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: 'Quan sát: hành động nào đang phải viết lặp đi lặp lại nhiều lần?',
      nhinQuickChoices: ['Cộng +10 điểm lặp lại 5 lần', 'Đổi màu nền 1 lần duy nhất'],
      tachQuestion: 'Tách cấu trúc vòng lặp gồm 3 phần:',
      tachSubtasks: ['Khởi tạo biến score = 0', 'Thân vòng lặp: score += 10', 'Số lần lặp chính xác: 5 lần'],
      timQuestion: 'Điều gì xảy ra nếu vòng lặp while không có điều kiện dừng?',
      timPatterns: ['Gây treo chương trình (Watchdog 3000ms của Sandbox sẽ ngắt bảo vệ!)'],
      kiemTraQuestion: 'Nếu muốn đạt 100 điểm, bạn chỉ cần sửa đúng 1 con số nào trong vòng lặp?',
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: '01. NHÌN — Bấm tay 20 lần vs 1 vòng lặp' },
      { time: '00:15', step: 'tach', label: '02. TÁCH — Khởi tạo, Thân lặp, Điều kiện dừng' },
      { time: '00:28', step: 'tim', label: '03. TÌM — Nhận diện mẫu lặp lại' },
      { time: '00:40', step: 'tong_hop_viet', label: '04. VIẾT — Viết vòng lặp for Python/JS' },
      { time: '00:52', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Chạy đạt 50 điểm' },
    ],
    xpReward: 50,
    primarySkill: 'tim',
  },
  {
    id: 'algo-boolean-vault',
    slug: 'boolean-vault',
    category: 'logic_foundation',
    categoryLabelVi: ALGORITHM_CATEGORY_LABELS.logic_foundation,
    difficulty: 'intermediate',
    timeComplexity: 'O(1)',
    title: 'Toán Tử Logic VÀ / HOẶC (Boolean) — Mở Két Sắt 3 Mật Mã',
    ageTiers: ['creator', 'builder'],
    logicConcept: 'Toán tử Logic AND / OR / NOT',
    hook3s: 'Nhập đúng 2/3 mật mã rồi mà két sắt vẫn mở toang vì dùng nhầm HOẶC thay vì VÀ!',
    captureTarget: 'playground',
    socialHashtags: ['#STEAMVERSE', '#BooleanLogic', '#ANDvsOR', '#CyberSecurityKids'],
    bugLabel: 'wrong_boolean_operator_or_vs_and',
    starterBlocks: [
      { id: 'bv1', type: 'if_obstacle', labelVi: 'Kiểm tra pin1 VÀ pin2 VÀ pin3 đều đúng' },
      { id: 'bv2', type: 'print_message', labelVi: 'Mở két an toàn', param: 'LOCKED' },
    ],
    starterCodePy: `# Két sắt 3 mật mã\npin1_ok = True\npin2_ok = True\npin3_ok = False\n# BUG: Dùng 'or' làm kẻ gian chỉ cần đúng 1 mã là mở được két!\nif pin1_ok or pin2_ok or pin3_ok:\n    print("UNLOCKED")\nelse:\n    print("LOCKED_SAFE")`,
    starterCodeJs: `// Két sắt 3 mật mã\nconst pin1Ok = true;\nconst pin2Ok = true;\nconst pin3Ok = false;\n// BUG: Dùng '||' làm kẻ gian chỉ cần đúng 1 mã là mở được két!\nif (pin1Ok || pin2Ok || pin3Ok) {\n  console.log("UNLOCKED");\n} else {\n  console.log("LOCKED_SAFE");\n}`,
    solutionCodePy: `pin1_ok = True\npin2_ok = True\npin3_ok = False\nif pin1_ok and pin2_ok and pin3_ok:\n    print("UNLOCKED")\nelse:\n    print("LOCKED_SAFE")`,
    solutionCodeJs: `const pin1Ok = true;\nconst pin2Ok = true;\nconst pin3Ok = false;\nif (pin1Ok && pin2Ok && pin3Ok) {\n  console.log("UNLOCKED");\n} else {\n  console.log("LOCKED_SAFE");\n}`,
    testCases: [
      {
        id: 't1',
        titleVi: 'Khi thiếu mật mã 3 (false), két sắt phải giữ LOCKED_SAFE',
        assertionHint: 'Đổi toán tử `or` / `||` thành `and` / `&&`.',
        expectedOutputContains: 'LOCKED_SAFE',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: 'Lỗ hổng bảo mật nào xảy ra khi dùng OR thay vì AND cho két sắt 3 lớp?',
      nhinQuickChoices: [
        'Chỉ cần đúng 1 trong 3 mã là két đã mở — mất an toàn!',
        'Két sắt không bao giờ mở được dù nhập đúng cả 3 mã',
      ],
      tachQuestion: 'Tách 3 điều kiện độc lập cần kiểm tra đồng thời:',
      tachSubtasks: ['pin1_ok == true', 'pin2_ok == true', 'pin3_ok == true'],
      timQuestion: 'So sánh bảng chân trị AND vs OR:',
      timPatterns: ['AND chỉ đúng khi TẤT CẢ đều đúng', 'OR đúng khi chỉ cần ÍT NHẤT 1 điều kiện đúng'],
      kiemTraQuestion: 'Trong thực tế, tính năng nào của ngân hàng dùng logic AND nhiều lớp như vậy?',
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: '01. NHÌN — Lỗ hổng két sắt mở bằng 1 mã!' },
      { time: '00:14', step: 'tach', label: '02. TÁCH — 3 lớp xác thực độc lập' },
      { time: '00:26', step: 'tim', label: '03. TÌM — Sự khác biệt giữa AND và OR' },
      { time: '00:39', step: 'tong_hop_viet', label: '04. VIẾT — Vá lỗ hổng bảo mật bằng AND' },
      { time: '00:50', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Kiểm thử trường hợp thiếu mã 3' },
    ],
    xpReward: 65,
    primarySkill: 'nhin',
  },
  {
    id: 'algo-list-snake-queue',
    slug: 'list-snake-queue',
    category: 'game_data_structures',
    categoryLabelVi: ALGORITHM_CATEGORY_LABELS.game_data_structures,
    difficulty: 'intermediate',
    timeComplexity: 'O(1)',
    title: 'Danh Sách & Hàng Đợi (List/Queue) — Cơ Chế Rắn Săn Mồi',
    ageTiers: ['creator', 'builder'],
    logicConcept: 'Mảng / Danh sách (List) & Hàng đợi (Queue)',
    hook3s: 'Ăn mồi xong thân con rắn dài ra và di chuyển mượt mà bằng cấu trúc dữ liệu nào?',
    captureTarget: 'playground',
    socialHashtags: ['#STEAMVERSE', '#SnakeGame', '#DataStructures', '#Queue', '#GameDev'],
    bugLabel: 'snake_tail_not_trimmed',
    starterBlocks: [
      { id: 'sn1', type: 'change_score', labelVi: 'Thêm tọa độ đầu mới vào danh sách', param: 1 },
      { id: 'sn2', type: 'if_obstacle', labelVi: 'Nếu không ăn mồi → Cắt bỏ đốt đuôi cuối' },
    ],
    starterCodePy: `# Cơ chế di chuyển Rắn Săn Mồi bằng List\nbody = ["(1,1)", "(1,2)", "(1,3)"]\nate_food = False\nbody.append("(1,4)")\n# BUG: Không ăn mồi nhưng quên cắt đốt đuôi đầu tiên (body.pop(0))!\nprint("SNAKE_LEN:", len(body))`,
    starterCodeJs: `// Cơ chế di chuyển Rắn Săn Mồi bằng Array/Queue\nconst body = ["(1,1)", "(1,2)", "(1,3)"];\nconst ateFood = false;\nbody.push("(1,4)");\n// BUG: Không ăn mồi nhưng quên cắt đốt đuôi đầu tiên (body.shift())!\nconsole.log("SNAKE_LEN:", body.length);`,
    solutionCodePy: `body = ["(1,1)", "(1,2)", "(1,3)"]\nate_food = False\nbody.append("(1,4)")\nif not ate_food:\n    body.pop(0)\nprint("SNAKE_LEN:", len(body))`,
    solutionCodeJs: `const body = ["(1,1)", "(1,2)", "(1,3)"];\nconst ateFood = false;\nbody.push("(1,4)");\nif (!ateFood) {\n  body.shift();\n}\nconsole.log("SNAKE_LEN:", body.length);`,
    testCases: [
      {
        id: 't1',
        titleVi: 'Khi chưa ăn mồi, độ dài rắn giữ nguyên SNAKE_LEN: 3',
        assertionHint: 'Cắt bỏ phần tử đầu (`body.pop(0)` trong Python hoặc `body.shift()` trong JS) khi chưa ăn mồi.',
        expectedOutputContains: 'SNAKE_LEN: 3',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: 'Rắn di chuyển tiến lên 1 ô mà không cần dịch từng đốt thân bằng cách nào?',
      nhinQuickChoices: [
        'Thêm 1 đốt đầu mới và xóa 1 đốt đuôi cũ (Queue FIFO)',
        'Vẽ lại toàn bộ bản đồ từ đầu mỗi giây',
      ],
      tachQuestion: 'Tách hành động mỗi khung hình của Rắn:',
      tachSubtasks: ['Thêm tọa độ đầu mới vào cuối mảng', 'Kiểm tra có ăn mồi không', 'Nếu không ăn mồi thì xóa đuôi'],
      timQuestion: 'Nhận diện cấu trúc dữ liệu Hàng đợi (FIFO — Vào trước ra trước):',
      timPatterns: ['Đốt thêm vào sớm nhất (đuôi) sẽ bị cắt đi trước tiên khi rắn trườn qua'],
      kiemTraQuestion: 'Làm sao phát hiện rắn tự cắn vào thân mình bằng danh sách `body`?',
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: '01. NHÌN — Bí mật thân rắn dài ra siêu mượt' },
      { time: '00:15', step: 'tach', label: '02. TÁCH — Thêm đầu & Cắt đuôi' },
      { time: '00:28', step: 'tim', label: '03. TÌM — Cấu trúc Hàng đợi Queue (FIFO)' },
      { time: '00:40', step: 'tong_hop_viet', label: '04. VIẾT — Sửa bug rắn tự dài vô tận' },
      { time: '00:52', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Kiểm chứng độ dài rắn' },
    ],
    xpReward: 70,
    primarySkill: 'tach',
  },
  {
    id: 'algo-collision-physics',
    slug: 'collision-physics',
    category: 'game_data_structures',
    categoryLabelVi: ALGORITHM_CATEGORY_LABELS.game_data_structures,
    difficulty: 'intermediate',
    timeComplexity: 'O(1)',
    title: 'Vật Lý & Phản Xạ Va Chạm — Bóng Đập Gạch (Pong)',
    ageTiers: ['creator', 'builder'],
    logicConcept: 'Vector vận tốc & Đảo chiều phản xạ',
    hook3s: 'Tại sao quả bóng Pong bay xuyên thủng tường thay vì bật ngược lại siêu mượt?',
    captureTarget: 'playground',
    socialHashtags: ['#STEAMVERSE', '#GamePhysics', '#Pong', '#VectorMath'],
    bugLabel: 'missing_velocity_invert',
    starterBlocks: [
      { id: 'cp1', type: 'if_obstacle', labelVi: 'Nếu bóng chạm tường → Đảo dấu vận tốc vx = -vx' },
      { id: 'cp2', type: 'print_message', labelVi: 'Kiểm tra hướng vận tốc mới', param: 'BOUNCE' },
    ],
    starterCodePy: `# Vật lý phản xạ va chạm Pong\nvx = 5\nhit_wall = True\n# BUG: Chạm tường nhưng chưa đảo chiều vận tốc vx = -vx!\nprint("NEXT_VX:", vx)`,
    starterCodeJs: `// Vật lý phản xạ va chạm Pong\nlet vx = 5;\nconst hitWall = true;\n// BUG: Chạm tường nhưng chưa đảo chiều vận tốc vx = -vx!\nconsole.log("NEXT_VX:", vx);`,
    solutionCodePy: `vx = 5\nhit_wall = True\nif hit_wall:\n    vx = -vx\nprint("NEXT_VX:", vx)`,
    solutionCodeJs: `let vx = 5;\nconst hitWall = true;\nif (hitWall) {\n  vx = -vx;\n}\nconsole.log("NEXT_VX:", vx);`,
    testCases: [
      {
        id: 't1',
        titleVi: 'Sau va chạm tường, vận tốc phải đảo chiều thành NEXT_VX: -5',
        assertionHint: 'Thêm câu lệnh đảo dấu `vx = -vx` khi `hit_wall` là đúng.',
        expectedOutputContains: 'NEXT_VX: -5',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: 'Trong hệ tọa độ 2D, vận tốc `vx = +5` nghĩa là bóng đang bay sang hướng nào?',
      nhinQuickChoices: ['Bay sang phải; muốn bật ngược sang trái thì đổi dấu thành -5', 'Đứng yên tại chỗ'],
      tachQuestion: 'Tách logic chuyển động và va chạm:',
      tachSubtasks: ['Cập nhật vị trí x = x + vx', 'Kiểm tra chạm biên trái/phải', 'Đảo dấu vx khi chạm biên'],
      timQuestion: 'Quy luật toán học của phản xạ đàn hồi 2D:',
      timPatterns: ['Chạm tường dọc đảo dấu vx; chạm trần/sàn đảo dấu vy'],
      kiemTraQuestion: 'Nếu muốn bóng bay nhanh thêm 10% mỗi lần chạm thanh trượt, công thức mới là gì?',
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: '01. NHÌN — Bóng Pong bay xuyên tường!' },
      { time: '00:14', step: 'tach', label: '02. TÁCH — Tọa độ (x,y) và Vận tốc (vx,vy)' },
      { time: '00:26', step: 'tim', label: '03. TÌM — Phép nhân -1 đảo chiều siêu mượt' },
      { time: '00:39', step: 'tong_hop_viet', label: '04. VIẾT — Vá bug phản xạ va chạm' },
      { time: '00:50', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Kiểm tra dấu vận tốc' },
    ],
    xpReward: 65,
    primarySkill: 'tong_hop_viet',
  },
  {
    id: 'algo-ai-critical-debug',
    slug: 'ai-critical-debug',
    category: 'ai_sdlc_pro',
    categoryLabelVi: ALGORITHM_CATEGORY_LABELS.ai_sdlc_pro,
    difficulty: 'intermediate',
    timeComplexity: 'O(1)',
    title: 'Bắt Quả Tang AI Viết Code Sai — Tư Duy Phản Biện & Kiểm Thử',
    ageTiers: ['creator', 'builder', 'innovator'],
    logicConcept: 'Tư duy phản biện AI & Boundary Testing',
    hook3s: 'Nhờ AI viết hàm kiểm tra giới hạn bản đồ game rắn mà rắn đi xuyên tường ngay mép 0!',
    captureTarget: 'playground',
    socialHashtags: ['#STEAMVERSE', '#AICriticalThinking', '#VibeCoding', '#DebugAI'],
    bugLabel: 'ai_off_by_one_boundary',
    starterBlocks: [
      { id: 'ai1', type: 'if_obstacle', labelVi: 'Kiểm tra biên 0 <= x < width' },
      { id: 'ai2', type: 'print_message', labelVi: 'Báo chạm tường biên chính xác', param: 'OUT_OF_BOUNDS' },
    ],
    starterCodePy: `# Bắt quả tang lỗi Off-by-one do AI sinh ra!\ndef is_out_of_bounds(x, width):\n    # BUG của AI: Dùng x > width thay vì x >= width (tọa độ hợp lệ là 0..width-1)!\n    return x < 0 or x > width\n\nprint("AT_BORDER_10:", is_out_of_bounds(10, 10))`,
    starterCodeJs: `// Bắt quả tang lỗi Off-by-one do AI sinh ra!\nfunction isOutOfBounds(x, width) {\n  // BUG của AI: Dùng x > width thay vì x >= width (tọa độ hợp lệ là 0..width-1)!\n  return x < 0 || x > width;\n}\nconsole.log("AT_BORDER_10:", isOutOfBounds(10, 10));`,
    solutionCodePy: `def is_out_of_bounds(x, width):\n    return x < 0 or x >= width\n\nprint("AT_BORDER_10:", is_out_of_bounds(10, 10))`,
    solutionCodeJs: `function isOutOfBounds(x, width) {\n  return x < 0 || x >= width;\n}\nconsole.log("AT_BORDER_10:", isOutOfBounds(10, 10));`,
    testCases: [
      {
        id: 't1',
        titleVi: 'Tại mép x = 10 (bản đồ rộng 10 ô 0..9) phải trả về true',
        assertionHint: 'Đổi `x > width` thành `x >= width` để vá lỗi off-by-one.',
        expectedOutputContains: 'AT_BORDER_10: true',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: 'Bản đồ rộng 10 ô đánh số từ 0 → 9. Vậy tọa độ x = 10 nằm trong hay ngoài tường?',
      nhinQuickChoices: [
        'Nằm NGOÀI tường (vì 10 ô hợp lệ là 0, 1, ..., 9)',
        'Vẫn nằm trong bản đồ',
      ],
      tachQuestion: 'Tách các giá trị biên cần test để kiểm tra code AI viết:',
      tachSubtasks: ['Biên âm: x = -1 (Ngoài)', 'Biên đầu: x = 0 (Trong)', 'Biên cuối: x = 9 (Trong) & x = 10 (Ngoài)'],
      timQuestion: 'Lỗi phổ biến nhất khi AI sinh code xử lý mảng/tọa độ là gì?',
      timPatterns: ['Lỗi lệch 1 đơn vị (Off-by-one error): nhầm `>` với `>=`'],
      kiemTraQuestion: 'Trước khi bấm Apply bất kỳ đoạn code nào từ Vibe Coding, bạn nên làm gì đầu tiên?',
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: '01. NHÌN — Bắt quả tang AI viết game rắn xuyên tường!' },
      { time: '00:15', step: 'tach', label: '02. TÁCH — Kiểm tra từng tọa độ biên 0..9' },
      { time: '00:28', step: 'tim', label: '03. TÌM — Lỗi kinh điển Off-by-one' },
      { time: '00:40', step: 'tong_hop_viet', label: '04. VIẾT — Đổi > thành >= trong 1 giây' },
      { time: '00:52', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Nguyên tắc kiểm chứng AI' },
    ],
    xpReward: 85,
    primarySkill: 'kiem_tra_cai_tien',
  },
  {
    id: 'algo-state-streak-mvp',
    slug: 'state-streak-mvp',
    category: 'ai_sdlc_pro',
    categoryLabelVi: ALGORITHM_CATEGORY_LABELS.ai_sdlc_pro,
    difficulty: 'advanced',
    timeComplexity: 'O(n)',
    title: 'State Machine & Streak MVP — Controlled Vibe Coding (18+ SDLC)',
    ageTiers: ['builder', 'innovator'],
    logicConcept: 'State Transition, Streak Algorithm & Controlled Vibe Diff',
    hook3s: 'Vibe Coding tạo app Habit Tracker đẹp long lanh nhưng đếm sai chuỗi ngày khi nghỉ 1 ngày!',
    captureTarget: 'playground',
    socialHashtags: ['#STEAMVERSE', '#VibeCoding', '#SDLC', '#SoftwareEngineering', '#MVP'],
    bugLabel: 'streak_reset_logic_bug',
    starterBlocks: [
      { id: 'p1', type: 'change_score', labelVi: 'Tính toán chuỗi ngày liên tiếp', param: 1 },
      { id: 'p2', type: 'print_message', labelVi: 'Kiểm tra Streak với dữ liệu biên', param: 'STREAK_CHECK' },
    ],
    starterCodePy: `# Pro MVP: Habit Tracker Streak Calculator\n# BUG: Không reset streak về 0 khi gặp ngày bỏ lỡ (False)!\ndef calc_current_streak(days_completed):\n    streak = 0\n    for done in days_completed:\n        if done:\n            streak += 1\n    return streak\n\nprint("CURRENT_STREAK:", calc_current_streak([True, True, False, True, True]))`,
    starterCodeJs: `// Pro MVP: Habit Tracker Streak Calculator\n// BUG: Không reset streak về 0 khi gặp ngày bỏ lỡ (false)!\nfunction calcCurrentStreak(daysCompleted) {\n  let streak = 0;\n  for (const done of daysCompleted) {\n    if (done) streak += 1;\n  }\n  return streak;\n}\nconsole.log("CURRENT_STREAK:", calcCurrentStreak([true, true, false, true, true]));`,
    solutionCodePy: `def calc_current_streak(days_completed):\n    streak = 0\n    for done in days_completed:\n        if done:\n            streak += 1\n        else:\n            streak = 0\n    return streak\n\nprint("CURRENT_STREAK:", calc_current_streak([True, True, False, True, True]))`,
    solutionCodeJs: `function calcCurrentStreak(daysCompleted) {\n  let streak = 0;\n  for (const done of daysCompleted) {\n    if (done) streak += 1;\n    else streak = 0;\n  }\n  return streak;\n}\nconsole.log("CURRENT_STREAK:", calcCurrentStreak([true, true, false, true, true]));`,
    testCases: [
      {
        id: 't1',
        titleVi: 'Chuỗi [true, true, false, true, true] phải trả về CURRENT_STREAK: 2',
        assertionHint: 'Thêm nhánh `else` đặt lại `streak = 0` khi ngày đó chưa hoàn thành.',
        expectedOutputContains: 'CURRENT_STREAK: 2',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: 'Define Problem Statement & Input/Output cho tính năng Streak của Habit Tracker:',
      nhinQuickChoices: [
        'Input: mảng boolean lịch sử từng ngày; Output: số ngày hoàn thành liên tiếp tính đến hôm nay',
        'Đếm tổng tất cả số ngày hoàn thành từ trước đến nay',
      ],
      tachQuestion: 'Decompose hệ thống thành 3 module độc lập:',
      tachSubtasks: [
        'Domain Logic: Hàm tính Current Streak & Best Streak thuần túy',
        'Data Layer: Lưu nhật ký check-in chuẩn ISO',
        'Verification: Test case biên (mảng rỗng, nghỉ 1 ngày giữa chừng, chuỗi toàn True)',
      ],
      timQuestion: 'Nhận diện quy luật trạng thái (State Transition Pattern):',
      timPatterns: [
        'Nếu done == true → streak += 1',
        'Nếu done == false → reset streak = 0 ngay lập tức',
      ],
      kiemTraQuestion: 'Nếu người dùng check-in 2 lần cùng 1 ngày, làm sao đảm bảo hàm Streak không bị cộng đúp?',
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: '01. NHÌN · Explore & Define PRD' },
      { time: '00:20', step: 'tach', label: '02. TÁCH · Architecture & Task Breakdown' },
      { time: '00:40', step: 'tim', label: '03. TÌM · State Transition Pattern' },
      { time: '01:05', step: 'tong_hop_viet', label: '04. VIẾT · Controlled Vibe Diff' },
      { time: '01:30', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA · Edge-Case QA' },
    ],
    xpReward: 100,
    primarySkill: 'product',
  },
];

export function getAlgorithmCatalog(filter?: {
  category?: AlgorithmCategory;
  ageTier?: AgeTier;
}): AlgorithmLesson[] {
  return ALGORITHM_CATALOG.filter((item) => {
    if (filter?.category && item.category !== filter.category) return false;
    if (filter?.ageTier && !item.ageTiers.includes(filter.ageTier)) return false;
    return true;
  });
}

export function findAlgorithmBySlugOrId(slugOrId: string): AlgorithmLesson | undefined {
  const key = slugOrId.trim().toLowerCase();
  return ALGORITHM_CATALOG.find(
    (item) => item.slug === key || item.id === key || item.slimeAlgo === key,
  );
}

export interface SocialMarketingBrief {
  jobId: string;
  algoSlug: string;
  title: string;
  category: AlgorithmCategory;
  logicConcept: string;
  timeComplexity: string;
  hook3s: string;
  captureTarget: SocialCaptureTarget;
  captureUrl: string;
  playableCtaUrl: string;
  utmLinks: {
    youtubeShorts: string;
    tiktok: string;
    reels: string;
  };
  fiveStepScriptOutline: Array<{ step: string; talkingPoint: string }>;
  hashtags: string[];
}

/**
 * Generates an evergreen Algorithm Short-Video & Marketing Brief for n8n + Google Drive + Colab GPU Factory.
 */
export function buildAlgorithmSocialBrief(
  algo: AlgorithmLesson,
  webBaseUrl = 'http://localhost:3010',
): SocialMarketingBrief {
  const cleanBase = webBaseUrl.replace(/\/$/, '');
  const captureUrl =
    algo.captureTarget === 'slime'
      ? `${cleanBase}/create/slime?algo=${algo.slimeAlgo ?? 'merge_sort'}&capture=916&autoplay=1`
      : `${cleanBase}/create/playground?algo=${algo.slug}`;
  const playableCtaUrl = `${cleanBase}/create/playground?algo=${algo.slug}`;

  return {
    jobId: `algo_${algo.slug.replace(/-/g, '_')}`,
    algoSlug: algo.slug,
    title: algo.title,
    category: algo.category,
    logicConcept: algo.logicConcept,
    timeComplexity: algo.timeComplexity,
    hook3s: algo.hook3s,
    captureTarget: algo.captureTarget,
    captureUrl,
    playableCtaUrl,
    utmLinks: {
      youtubeShorts: `${playableCtaUrl}&utm_source=youtube_shorts&utm_medium=short_video&utm_campaign=${algo.slug}`,
      tiktok: `${playableCtaUrl}&utm_source=tiktok&utm_medium=short_video&utm_campaign=${algo.slug}`,
      reels: `${playableCtaUrl}&utm_source=reels&utm_medium=short_video&utm_campaign=${algo.slug}`,
    },
    fiveStepScriptOutline: [
      { step: '01. NHÌN (Hook 0–5s)', talkingPoint: algo.hook3s },
      { step: '02. TÁCH (5–15s)', talkingPoint: algo.fiveStepPrompts.tachSubtasks.join(' → ') },
      { step: '03. TÌM (15–28s)', talkingPoint: algo.fiveStepPrompts.timPatterns[0] ?? algo.logicConcept },
      { step: '04. TỔNG HỢP & VIẾT (28–42s)', talkingPoint: `Triển khai trực quan song ngữ Python & JavaScript (${algo.timeComplexity}).` },
      { step: '05. KIỂM TRA & CTA (42–55s)', talkingPoint: `Vào STEAMVERSE tự sửa Bug "${algo.title}" & Remix ngay — link ở Bio / Bình luận ghim!` },
    ],
    hashtags: algo.socialHashtags,
  };
}
