export const swipeRevealWidth = 72;

export function swipeDirection(dx: number, dy: number) {
  if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.4) return 'horizontal';
  if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) return 'vertical';
  return undefined;
}

export function resistedSwipe(distance: number) {
  if (distance <= swipeRevealWidth) return Math.max(0, distance);
  return Math.min(96, swipeRevealWidth + .28 * (distance - swipeRevealWidth));
}

export function shouldRevealSwipe(distance: number, velocity: number, wasOpen: boolean) {
  if (wasOpen) return distance > swipeRevealWidth - 24;
  return distance >= 36 || (distance >= 20 && velocity >= .45);
}
