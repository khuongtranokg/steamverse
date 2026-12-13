export type VisualBlockType =
  | 'move_forward'
  | 'turn_right'
  | 'turn_left'
  | 'repeat_n'
  | 'if_obstacle'
  | 'change_score'
  | 'print_message';

export interface VisualBlock {
  id: string;
  type: VisualBlockType;
  labelVi: string;
  param?: number | string;
}

export interface BilingualCodeLine {
  blockId: string;
  pyLine: string;
  jsLine: string;
  lineNumber: number;
}

export interface BilingualBlockOutput {
  pythonCode: string;
  javascriptCode: string;
  mappings: BilingualCodeLine[];
}

export const VISUAL_BLOCK_PALETTE: Omit<VisualBlock, 'id'>[] = [
  { type: 'move_forward', labelVi: 'Đi thẳng 1 bước', param: 1 },
  { type: 'turn_right', labelVi: 'Rẽ phải 90°' },
  { type: 'turn_left', labelVi: 'Rẽ trái 90°' },
  { type: 'repeat_n', labelVi: 'Lặp lại N lần', param: 3 },
  { type: 'if_obstacle', labelVi: 'Nếu chạm tường → Rẽ phải' },
  { type: 'change_score', labelVi: 'Cộng điểm +10', param: 10 },
  { type: 'print_message', labelVi: 'In thông báo', param: 'Đã tìm thấy kho báu!' },
];

/**
 * Generates 1-1 synchronized Python and JavaScript code from Visual Coding blocks,
 * preserving exact blockId <-> lineNumber mappings for step-by-step highlighting (FR-11).
 */
export function compileVisualBlocksToBilingualCode(blocks: VisualBlock[]): BilingualCodeLine[] {
  return blocks.map((block, index) => {
    const lineNumber = index + 1;
    switch (block.type) {
      case 'move_forward': {
        const steps = Number(block.param ?? 1);
        return {
          blockId: block.id,
          lineNumber,
          pyLine: `robot.move_forward(${steps})`,
          jsLine: `robot.moveForward(${steps});`,
        };
      }
      case 'turn_right':
        return {
          blockId: block.id,
          lineNumber,
          pyLine: 'robot.turn_right()',
          jsLine: 'robot.turnRight();',
        };
      case 'turn_left':
        return {
          blockId: block.id,
          lineNumber,
          pyLine: 'robot.turn_left()',
          jsLine: 'robot.turnLeft();',
        };
      case 'repeat_n': {
        const n = Number(block.param ?? 3);
        return {
          blockId: block.id,
          lineNumber,
          pyLine: `for step in range(${n}): robot.move_forward(1)`,
          jsLine: `for (let step = 0; step < ${n}; step++) { robot.moveForward(1); }`,
        };
      }
      case 'if_obstacle':
        return {
          blockId: block.id,
          lineNumber,
          pyLine: 'if robot.has_wall_ahead(): robot.turn_right()',
          jsLine: 'if (robot.hasWallAhead()) { robot.turnRight(); }',
        };
      case 'change_score': {
        const pts = Number(block.param ?? 10);
        return {
          blockId: block.id,
          lineNumber,
          pyLine: `score += ${pts}`,
          jsLine: `score += ${pts};`,
        };
      }
      case 'print_message': {
        const msg = String(block.param ?? 'Xin chào STEAMVERSE!').replace(/"/g, '\\"');
        return {
          blockId: block.id,
          lineNumber,
          pyLine: `print("${msg}")`,
          jsLine: `console.log("${msg}");`,
        };
      }
    }
  });
}

export function renderBilingualBlocks(blocks: VisualBlock[]): BilingualBlockOutput {
  const mappings = compileVisualBlocksToBilingualCode(blocks);
  return {
    pythonCode: mappings.map((m) => m.pyLine).join('\n'),
    javascriptCode: mappings.map((m) => m.jsLine).join('\n'),
    mappings,
  };
}
