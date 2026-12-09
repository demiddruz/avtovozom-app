export function cropRegion(imageWidth: number, imageHeight: number, frameWidth: number, frameHeight: number, position: { zoom: number; x: number; y: number }) {
  if (![imageWidth, imageHeight, frameWidth, frameHeight].every(n => Number.isFinite(n) && n > 0)) throw new Error("Некорректный размер фотографии");
  const scale = Math.max(frameWidth / imageWidth, frameHeight / imageHeight) * Math.max(1, Math.min(3, position.zoom));
  const width = Math.min(imageWidth, Math.max(1, Math.round(frameWidth / scale)));
  const height = Math.min(imageHeight, Math.max(1, Math.round(frameHeight / scale)));
  const originX = Math.max(0, Math.min(imageWidth - width, Math.round((imageWidth * scale - frameWidth) / (2 * scale) - position.x / scale)));
  const originY = Math.max(0, Math.min(imageHeight - height, Math.round((imageHeight * scale - frameHeight) / (2 * scale) - position.y / scale)));
  return { originX, originY, width, height };
}
