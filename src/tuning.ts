export const PLAYER = {
  height: 1.42, radius: 0.25, walk: 1.64, run: 4.05, acceleration: 15,
  turn: 17, gravity: 16, jump: 5.65, coyoteTime: 0.11, jumpBuffer: 0.13,
  step: 0.26,
};
export const CAMERA = { distance: 5.46, pitch: 0.20, orbit: 2.15, drag: 0.006, lookHeight: 1.19 };
const ramonaScale = 1.5;
export const DOG = {
  height: 0.69 * ramonaScale, radius: 0.24 * ramonaScale,
  shadowWidth: 0.99 * ramonaScale, shadowLength: 1.44 * ramonaScale,
  side: 0.94, behind: 1.36, start: 0.95, stop: 0.28,
  walk: 1.78, run: 5.55, flyBySpeed: 7.1, turn: 9, abandonAt: 7.5,
  interestRange: 9, firstInterest: 1.8, interestCooldown: 32, sniffSeconds: 2.8,
  firstFlyBy: 23, flyByCooldown: 42, recoverySeconds: 4.5,
  step: 0.23, pathClearance: 0.15, detourRange: 20, replanDelay: 0.45, replanDistance: 1.8,
};
