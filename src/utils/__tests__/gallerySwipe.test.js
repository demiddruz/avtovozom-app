import { shouldDismissPhoto } from "../gallerySwipe";

it("dismisses a deliberate downward pull or a short downward flick", () => {
  expect(shouldDismissPhoto(135, 0, 800)).toBe(true);
  expect(shouldDismissPhoto(30, 1000, 800)).toBe(true);
  expect(shouldDismissPhoto(110, 0, 640)).toBe(true);
});
it("keeps the photo open on small movements and upward swipes", () => {
  expect(shouldDismissPhoto(10, 900, 800)).toBe(false);
  expect(shouldDismissPhoto(75, 200, 800)).toBe(false);
  expect(shouldDismissPhoto(-200, -1000, 800)).toBe(false);
});
