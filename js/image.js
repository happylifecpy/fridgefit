// 照片只在手機上縮小後送出，不會存檔。
export async function shrinkPhoto(file, maxSide = 1600, maxBytes = 1024 * 1024) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  let scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  for (let i = 0; i < 6; i++) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * scale));
    c.height = Math.max(1, Math.round(bmp.height * scale));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    for (const q of [0.85, 0.7, 0.55]) {
      const base64 = c.toDataURL('image/jpeg', q).split(',')[1];
      const bytes = Math.floor(base64.length * 0.75);
      if (bytes <= maxBytes) { bmp.close?.(); return { base64, bytes, width: c.width, height: c.height }; }
    }
    scale *= 0.75;
  }
  throw new Error('photo-too-large');
}
