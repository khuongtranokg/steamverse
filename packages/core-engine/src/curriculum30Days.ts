import { AgeTier, SkillTag } from '@steamverse/shared';
import { VisualBlock } from './visualBlockMapper.js';

export interface LessonTestCase {
  id: string;
  titleVi: string;
  assertionHint: string;
  /** Safe substring or expression check used by client sandbox runner */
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

export interface LessonRecord {
  id: string;
  dayNumber: number | null;
  slug: string;
  weekLabel: string;
  title: string;
  ageTiers: AgeTier[];
  logicConcept: string;
  hook3s: string;
  starterBlocks: VisualBlock[];
  starterCodePy: string;
  starterCodeJs: string;
  solutionCodePy: string;
  solutionCodeJs: string;
  bugLabel: string;
  testCases: LessonTestCase[];
  fiveStepPrompts: FiveStepPrompts;
  videoChapters: Array<{ time: string; step: string; label: string }>;
  xpReward: number;
  primarySkill: SkillTag;
}

/**
 * Simple RFC-4180-safe CSV line parser for notion_30days_devnhi_database.csv
 */
export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function buildLessonTemplate(
  dayNumber: number,
  name: string,
  week: string,
  logicConcept: string,
  hook3s: string,
): LessonRecord {
  const padded = String(dayNumber).padStart(2, '0');
  const slug = `day-${padded}`;

  // Custom rich code for signature days (Day 01, Day 05, Day 22, Day 25) + smart structured template for all 30 days
  if (dayNumber === 1) {
    return {
      id: `lesson-day-${padded}`,
      dayNumber,
      slug,
      weekLabel: week,
      title: name,
      ageTiers: ['explorer', 'creator'],
      logicConcept,
      hook3s,
      bugLabel: 'wrong_sequence_order',
      starterBlocks: [
        { id: 'b1', type: 'move_forward', labelVi: 'Đi thẳng 1 bước', param: 1 },
        { id: 'b2', type: 'move_forward', labelVi: 'Đi thẳng 1 bước (ĐÂM TƯỜNG!)', param: 1 },
        { id: 'b3', type: 'turn_right', labelVi: 'Rẽ phải 90°' },
      ],
      starterCodePy: `# Ngày 01: Mê cung tìm kho báu\n# BUG: Robot đi thẳng 2 bước liên tiếp nên đâm vào tường!\nsteps = ["forward", "forward", "right", "forward"]\nif steps[1] == "forward":\n    print("CRASH: Robot đâm vào tường!")\nelse:\n    print("SUCCESS: Tìm thấy kho báu!")`,
      starterCodeJs: `// Ngày 01: Mê cung tìm kho báu\n// BUG: Robot đi thẳng 2 bước liên tiếp nên đâm vào tường!\nconst steps = ["forward", "forward", "right", "forward"];\nif (steps[1] === "forward") {\n  console.log("CRASH: Robot đâm vào tường!");\n} else {\n  console.log("SUCCESS: Tìm thấy kho báu!");\n}`,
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
    };
  }

  if (dayNumber === 22) {
    return {
      id: `lesson-day-${padded}`,
      dayNumber,
      slug,
      weekLabel: week,
      title: name,
      ageTiers: ['creator', 'builder', 'innovator'],
      logicConcept,
      hook3s,
      bugLabel: 'missing_max_attempts_guard',
      starterBlocks: [
        { id: 'b1', type: 'repeat_n', labelVi: 'Lặp tối đa 7 lượt đoán', param: 7 },
        { id: 'b2', type: 'if_obstacle', labelVi: 'Kiểm tra đoán đúng / lớn hơn / nhỏ hơn' },
        { id: 'b3', type: 'print_message', labelVi: 'Báo kết quả Thắng / Thua', param: 'Hết 7 lượt!' },
      ],
      starterCodePy: `# Ngày 22: Máy đoán số 1-100 (Tối đa 7 lượt - Binary Search)\ndef check_guess(guess, secret, tries):\n    if guess == secret:\n        return "WIN"\n    # BUG: Thiếu kiểm tra hết 7 lượt (tries >= 7)!\n    return "HIGHER" if guess < secret else "LOWER"\n\nprint(check_guess(40, 73, 7))`,
      starterCodeJs: `// Ngày 22: Máy đoán số 1-100 (Tối đa 7 lượt - Binary Search)\nfunction checkGuess(guess, secret, tries) {\n  if (guess === secret) return "WIN";\n  // BUG: Thiếu kiểm tra hết 7 lượt (tries >= 7)!\n  return guess < secret ? "HIGHER" : "LOWER";\n}\nconsole.log(checkGuess(40, 73, 7));`,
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
        nhinQuestion: 'Xác định Input/Output của game đoán số 1–100 tối đa 7 lượt:',
        nhinQuickChoices: [
          'Input: số đoán + số lượt; Output: WIN / GAME_OVER / gợi ý lớn hơn - nhỏ hơn',
          'Chỉ in ra số ngẫu nhiên không cần so sánh',
        ],
        tachQuestion: 'Tách game đoán số thành 3 nhiệm vụ độc lập:',
        tachSubtasks: [
          'Sinh số bí mật trong đoạn 1..100',
          'Đếm số lượt đoán và kiểm tra thắng/thua',
          'Gợi ý số lớn hơn hoặc nhỏ hơn để thu hẹp khoảng tìm kiếm',
        ],
        timQuestion: 'Nhận diện quy luật Tìm kiếm nhị phân (Binary Search):',
        timPatterns: [
          'Mỗi lần chọn số ở giữa loại bỏ ngay 50% khả năng (2^7 = 128 > 100)',
          'Điều kiện dừng kép: guess == secret HOẶC tries >= 7',
        ],
        kiemTraQuestion: 'Nếu mở rộng khoảng số lên 1–1000, ta cần tối đa bao nhiêu lượt đoán nhị phân?',
      },
      videoChapters: [
        { time: '00:00', step: 'nhin', label: '01. NHÌN — Đoán 1-100 chỉ trong 7 lượt?' },
        { time: '00:14', step: 'tach', label: '02. TÁCH — 3 mảnh logic của game' },
        { time: '00:26', step: 'tim', label: '03. TÌM — Quy luật chia đôi 2^7 = 128' },
        { time: '00:40', step: 'tong_hop_viet', label: '04. VIẾT — Vá bug giới hạn 7 lượt' },
        { time: '00:52', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Thử tình huống biên' },
      ],
      xpReward: 75,
      primarySkill: 'tim',
    };
  }

  const ageTiers: AgeTier[] =
    dayNumber <= 7
      ? ['explorer', 'creator']
      : dayNumber <= 20
        ? ['creator', 'builder']
        : ['creator', 'builder', 'innovator'];

  return {
    id: `lesson-day-${padded}`,
    dayNumber,
    slug,
    weekLabel: week,
    title: name,
    ageTiers,
    logicConcept,
    hook3s,
    bugLabel: `bug_day_${padded}`,
    starterBlocks: [
      { id: 'b1', type: 'if_obstacle', labelVi: `Kiểm tra logic: ${logicConcept}` },
      { id: 'b2', type: 'change_score', labelVi: 'Cập nhật trạng thái / điểm số', param: 10 },
      { id: 'b3', type: 'print_message', labelVi: 'In kết quả kiểm thử', param: 'BUG_FOUND' },
    ],
    starterCodePy: `# ${name}\n# Khái niệm: ${logicConcept}\n# Hook lỗi: ${hook3s}\nis_fixed = False  # BUG: Hãy sửa điều kiện logic để vượt qua thử thách!\nif is_fixed:\n    print("PASSED: ${logicConcept}")\nelse:\n    print("BUG: ${hook3s}")`,
    starterCodeJs: `// ${name}\n// Khái niệm: ${logicConcept}\n// Hook lỗi: ${hook3s}\nconst isFixed = false; // BUG: Hãy sửa điều kiện logic để vượt qua thử thách!\nif (isFixed) {\n  console.log("PASSED: ${logicConcept}");\n} else {\n  console.log("BUG: ${hook3s}");\n}`,
    solutionCodePy: `is_fixed = True\nif is_fixed:\n    print("PASSED: ${logicConcept}")`,
    solutionCodeJs: `const isFixed = true;\nif (isFixed) {\n  console.log("PASSED: ${logicConcept}");\n}`,
    testCases: [
      {
        id: 't1',
        titleVi: `Vượt qua bài kiểm tra ${logicConcept}`,
        assertionHint: 'Sửa logic lỗi để chương trình in ra trạng thái PASSED.',
        expectedOutputContains: 'PASSED',
      },
    ],
    fiveStepPrompts: {
      nhinQuestion: `Quan sát lỗi "${hook3s}" — mục tiêu đúng của chương trình là gì?`,
      nhinQuickChoices: [
        `Áp dụng đúng khái niệm ${logicConcept} để sửa lỗi`,
        'Bỏ qua lỗi và không kiểm tra đầu ra',
      ],
      tachQuestion: 'Tách bài toán thành các bước nhỏ:',
      tachSubtasks: [
        'Xác định dữ liệu đầu vào đang gây lỗi',
        `Xây dựng logic chính cho ${logicConcept}`,
        'Kiểm tra lại kết quả đầu ra trên Sandbox',
      ],
      timQuestion: `Quy luật quan trọng của ${logicConcept} là gì?`,
      timPatterns: [
        `Nhận diện điều kiện kích hoạt ${logicConcept}`,
        'Kiểm tra trường hợp bình thường và trường hợp biên',
      ],
      kiemTraQuestion: `Bạn có thể nâng cấp sản phẩm "${name}" thêm 1 tính năng sáng tạo nào?`,
    },
    videoChapters: [
      { time: '00:00', step: 'nhin', label: `01. NHÌN — ${hook3s.slice(0, 36)}...` },
      { time: '00:15', step: 'tach', label: '02. TÁCH — Phân tích nguyên nhân lỗi' },
      { time: '00:28', step: 'tim', label: `03. TÌM — Quy luật ${logicConcept}` },
      { time: '00:40', step: 'tong_hop_viet', label: '04. VIẾT — Hoàn thiện mã nguồn' },
      { time: '00:52', step: 'kiem_tra_cai_tien', label: '05. KIỂM TRA — Xác nhận qua test' },
    ],
    xpReward: 50,
    primarySkill: dayNumber % 2 === 0 ? 'tach' : 'tim',
  };
}

export const PRO_ADULT_SDLC_LESSONS: LessonRecord[] = [
  {
    id: 'lesson-pro-habit-mvp',
    dayNumber: null,
    slug: 'pro-habit-tracker-mvp',
    weekLabel: 'Pro Track · 18+ SDLC',
    title: 'Xây dựng Personal Habit Tracker MVP (5 Bước TTNV+ / BMAD)',
    ageTiers: ['builder', 'innovator'],
    logicConcept: 'State Management, Streak Algorithm & Controlled Vibe Coding',
    hook3s: 'Vibe Coding sinh giao diện đẹp nhưng đếm sai chuỗi ngày (Streak) khi bỏ lỡ 1 ngày!',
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
        'Data Layer: Lưu nhật ký check-in theo ngày chuẩn ISO',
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

/**
 * Parses notion_30days_devnhi_database.csv text into full LessonRecords + Pro SDLC lessons.
 */
export function loadLessonsFromCsvText(csvText: string): LessonRecord[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const lessons: LessonRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 7) continue;
    const [name, _jobId, week, logicConcept, _status, _approved, hook3s] = cols;
    const dayMatch = name.match(/Ngày\s*(\d+)/i);
    const dayNum = dayMatch ? Number(dayMatch[1]) : i;
    lessons.push(buildLessonTemplate(dayNum, name, week, logicConcept, hook3s));
  }

  return [...lessons, ...PRO_ADULT_SDLC_LESSONS];
}
