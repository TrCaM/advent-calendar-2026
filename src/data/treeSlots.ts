export interface TreeSlot {
  day: number;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
}

// 24 balanced ornament anchor points across the triangular Christmas tree canopy
export const TREE_SLOTS: TreeSlot[] = [
  { day: 1, x: 50, y: 18 },
  { day: 2, x: 43, y: 26 },
  { day: 3, x: 57, y: 26 },
  { day: 4, x: 37, y: 34 },
  { day: 5, x: 50, y: 33 },
  { day: 6, x: 63, y: 34 },
  { day: 7, x: 33, y: 42 },
  { day: 8, x: 45, y: 41 },
  { day: 9, x: 56, y: 42 },
  { day: 10, x: 67, y: 43 },
  { day: 11, x: 29, y: 51 },
  { day: 12, x: 41, y: 50 },
  { day: 13, x: 52, y: 51 },
  { day: 14, x: 63, y: 50 },
  { day: 15, x: 72, y: 52 },
  { day: 16, x: 26, y: 61 },
  { day: 17, x: 37, y: 60 },
  { day: 18, x: 48, y: 61 },
  { day: 19, x: 59, y: 60 },
  { day: 20, x: 71, y: 61 },
  { day: 21, x: 30, y: 71 },
  { day: 22, x: 43, y: 70 },
  { day: 23, x: 57, y: 71 },
  { day: 24, x: 69, y: 70 },
];

export function charmSrc(charmId: number): string {
  const clamped = Math.max(1, Math.min(24, charmId));
  const padded = String(clamped).padStart(2, '0');
  return `${import.meta.env.BASE_URL}assets/charms/charm-${padded}.png`;
}
