export function shouldDismissPhoto(distance: number, velocity: number, height: number) {
  "worklet";
  return distance >= Math.min(142, height * 0.16) || (distance >= 26 && velocity >= 850);
}
