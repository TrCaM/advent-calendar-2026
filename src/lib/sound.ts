import { Howl, Howler } from 'howler';

type SfxName = 'door-open' | 'chime' | 'hang-sparkle' | 'locked' | 'click' | 'paper-unfold';

const base = import.meta.env.BASE_URL;

let sounds: Record<SfxName, Howl> | null = null;
let isMuted = false;

function ensureSounds(): Record<SfxName, Howl> {
  if (!sounds) {
    sounds = {
      'door-open': new Howl({ src: [`${base}assets/sfx/door-open.ogg`], volume: 0.6 }),
      chime: new Howl({ src: [`${base}assets/sfx/chime.ogg`], volume: 0.5 }),
      'hang-sparkle': new Howl({ src: [`${base}assets/sfx/hang-sparkle.ogg`], volume: 0.65 }),
      locked: new Howl({ src: [`${base}assets/sfx/locked.ogg`], volume: 0.5 }),
      click: new Howl({ src: [`${base}assets/sfx/click.ogg`], volume: 0.45 }),
      'paper-unfold': new Howl({ src: [`${base}assets/sfx/paper-unfold.ogg`], volume: 0.55 }),
    };
  }
  return sounds;
}

export function playSfx(name: SfxName): void {
  if (isMuted) return;
  try {
    const map = ensureSounds();
    map[name].play();
  } catch {
    // Ignore audio errors if browser blocks before gesture
  }
}

export function setSoundMuted(muted: boolean): void {
  isMuted = muted;
  Howler.mute(muted);
}

export function getSoundMuted(): boolean {
  return isMuted;
}
