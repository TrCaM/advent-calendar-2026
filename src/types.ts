export interface WishDay {
  day: number;
  title: string;
  wish: string;
  charmId: number;
  imageUrl?: string;
  imageCaption?: string;
}

export interface CalendarData {
  name: string;
  senderName: string;
  greeting: string;
  days: WishDay[];
}

export interface StoredProgress {
  openedDays: number[];
  hungDays: number[];
}
