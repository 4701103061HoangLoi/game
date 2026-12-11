import type { Gesture } from '../games/gesture';

const paths: Record<Gesture, string> = {
  palm: '<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7c0 4-3 7-7 7h-1c-3 0-4-2-6-4l-3-4a1.5 1.5 0 0 1 2-2l3 2Z"/>',
  fist: '<path d="M5 11V7a2 2 0 0 1 4 0v3-5a2 2 0 0 1 4 0v5-4a2 2 0 0 1 4 0v5-3a2 2 0 0 1 4 0v7c0 4-3 7-7 7h-2c-4 0-7-3-7-7v-3a2 2 0 0 1 2-2h6a2 2 0 0 1 0 4H9"/>',
  thumb: '<path d="M8 10 12 3a2 2 0 0 1 3 2l-1 5h5a2 2 0 0 1 2 2l-2 8a2 2 0 0 1-2 1H8V10Z"/><rect x="3" y="10" width="5" height="11" rx="1"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 9h.01M16 9h.01M7.5 14a5 5 0 0 0 9 0"/>',
  mouth: '<circle cx="12" cy="12" r="9"/><path d="M8 8.5h.01M16 8.5h.01"/><ellipse cx="12" cy="15" rx="3" ry="4"/>',
  victory: '<path d="m8 12-3-8a1.5 1.5 0 0 1 3-1l4 8 3-8a1.5 1.5 0 0 1 3 1l-3 8h3a2 2 0 0 1 2 2v2c0 4-3 6-7 6s-7-2-7-6v-3a2 2 0 0 1 2-1Z"/><path d="m8 13 5 3m2-4-3 4"/>',
  point: '<path d="M10 12V4a2 2 0 0 1 4 0v7h4a3 3 0 0 1 3 3v2c0 4-3 6-7 6h-2c-3 0-5-2-6-4l-3-5a2 2 0 0 1 3-2l4 3"/>',
  thumbDown: '<g transform="rotate(180 12 12)"><path d="M8 10 12 3a2 2 0 0 1 3 2l-1 5h5a2 2 0 0 1 2 2l-2 8a2 2 0 0 1-2 1H8V10Z"/><rect x="3" y="10" width="5" height="11" rx="1"/></g>',
  love: '<path d="M7 13V4a1.5 1.5 0 0 1 3 0v8-3a1.5 1.5 0 0 1 3 0v3-2a1.5 1.5 0 0 1 3 0v2-6a1.5 1.5 0 0 1 3 0v10c0 4-3 6-7 6s-5-2-7-5l-3-4a1.5 1.5 0 0 1 2-2l3 2Z"/>',
  wink: '<circle cx="12" cy="12" r="9"/><path d="M7 9h3m6 0h.01M8 15q4 4 8 0"/>',
  brows: '<circle cx="12" cy="12" r="9"/><path d="m6 7 4-1m4 0 4 1M8 10h.01M16 10h.01M9 16h6"/>',
  pucker: '<circle cx="12" cy="12" r="9"/><path d="M8 9h.01M16 9h.01m-6 5 2 1-2 1m4-2-2 1 2 1"/>',
  surprise: '<circle cx="12" cy="12" r="9"/><path d="M6 6q2-2 4 0m4 0q2-2 4 0M8 9h.01M16 9h.01"/><ellipse cx="12" cy="15" rx="2.5" ry="3.5"/>',
  frown: '<circle cx="12" cy="12" r="9"/><path d="m6 7 4 2m4 0 4-2M8 11h.01M16 11h.01M8 17q4-4 8 0"/>',
  press: '<circle cx="12" cy="12" r="9"/><path d="M8 9h.01M16 9h.01M8 15h8m-7 2h6"/>',
};

export function gestureIcon(id: Gesture) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id]}</svg>`;
}
