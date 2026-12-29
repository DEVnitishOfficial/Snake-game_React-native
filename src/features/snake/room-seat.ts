// Remembers our place in a room, so coming back gives the same one.
// Phone: memory is enough, because closing the app gives up the place anyway.
// Metro picks room-seat.web.ts for the website.

export type Seat = { code: string; key: string };

let seat: Seat | null = null;

export const getSeat = (): Seat | null => seat;

export function saveSeat(next: Seat | null) {
  seat = next;
}
