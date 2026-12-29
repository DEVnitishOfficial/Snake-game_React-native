import type { Seat } from './room-seat';

// Browser: survives reloading the page. sessionStorage belongs to one tab, so
// two tabs can be two players. localStorage would make them fight over one place.

const KEY = 'snake.seat';

export function getSeat(): Seat | null {
  try {
    const seat = JSON.parse(window.sessionStorage.getItem(KEY) ?? 'null');
    return typeof seat?.code === 'string' && typeof seat?.key === 'string' ? seat : null;
  } catch {
    return null;
  }
}

export function saveSeat(seat: Seat | null) {
  try {
    if (seat) window.sessionStorage.setItem(KEY, JSON.stringify(seat));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // Blocked in some private modes. Only a page reload would then lose the place.
  }
}
