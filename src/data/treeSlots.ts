export const TOTAL_CHARMS = 48;

export interface TreeOption {
  id: string;
  label: string;
  src: string;
  topperY: number;
}

export const TREE_OPTIONS: TreeOption[] = [
  {
    id: 'classic-green',
    label: 'Thông Xanh Cổ Điển',
    src: `${import.meta.env.BASE_URL}assets/tree/christmas-tree.gif`,
    topperY: 2.5,
  },
  {
    id: 'frosty-teal',
    label: 'Thông Tuyết Ngọc',
    src: `${import.meta.env.BASE_URL}assets/tree/tree-teal.gif`,
    topperY: 2.5,
  },
  {
    id: 'fantasy-snow',
    label: 'Thông Thần Tiên',
    src: `${import.meta.env.BASE_URL}assets/tree/tree-fantasy.gif`,
    topperY: 2.5,
  },
];

export function getTreeOption(treeId?: string): TreeOption {
  return TREE_OPTIONS.find((t) => t.id === treeId) ?? TREE_OPTIONS[0];
}

export interface TreeSlot {
  day: number;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  isTopper?: boolean;
}

// 23 balanced ornament anchor points across the triangular canopy + Day 24 as the tree topper
export const TREE_SLOTS: TreeSlot[] = [
  { day: 1, x: 50, y: 21 },
  { day: 2, x: 42, y: 30 },
  { day: 3, x: 58, y: 30 },
  { day: 4, x: 35, y: 39 },
  { day: 5, x: 50, y: 38 },
  { day: 6, x: 65, y: 39 },
  { day: 7, x: 31, y: 48 },
  { day: 8, x: 44, y: 47 },
  { day: 9, x: 57, y: 48 },
  { day: 10, x: 69, y: 49 },
  { day: 11, x: 26, y: 58 },
  { day: 12, x: 38, y: 57 },
  { day: 13, x: 50, y: 58 },
  { day: 14, x: 62, y: 57 },
  { day: 15, x: 74, y: 58 },
  { day: 16, x: 24, y: 68 },
  { day: 17, x: 36, y: 67 },
  { day: 18, x: 48, y: 68 },
  { day: 19, x: 60, y: 67 },
  { day: 20, x: 73, y: 68 },
  { day: 21, x: 31, y: 77 },
  { day: 22, x: 50, y: 76 },
  { day: 23, x: 69, y: 77 },
  { day: 24, x: 50, y: 2.5, isTopper: true },
];

export function charmSrc(charmId: number): string {
  const clamped = Math.max(1, Math.min(TOTAL_CHARMS, charmId));
  const padded = String(clamped).padStart(2, '0');
  return `${import.meta.env.BASE_URL}assets/charms/charm-${padded}.png`;
}

export function giftSrc(giftIndex: number): string {
  const clamped = ((giftIndex - 1) % 7) + 1;
  const padded = String(clamped).padStart(2, '0');
  return `${import.meta.env.BASE_URL}assets/gifts/gift-${padded}.png`;
}
