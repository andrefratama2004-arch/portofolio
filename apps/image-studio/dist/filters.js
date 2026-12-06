export function buildCssFilterString(f) {
    return [
        `brightness(${f.brightness}%)`,
        `contrast(${f.contrast}%)`,
        `saturate(${f.saturate}%)`,
        `sepia(${f.sepia}%)`,
        `hue-rotate(${f.hueRotate}deg)`,
        `grayscale(${f.grayscale}%)`,
        f.blur > 0 ? `blur(${f.blur}px)` : '',
    ]
        .filter(Boolean)
        .join(' ');
}
export function renderFilteredCanvas(canvas, img, filters, showOriginal = false, exportMode = false) {
    const maxPreview = 1000;
    const scale = exportMode
        ? 1
        : Math.min(1, maxPreview / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx)
        return;
    ctx.clearRect(0, 0, w, h);
    ctx.filter = showOriginal ? 'none' : buildCssFilterString(filters);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    ctx.filter = 'none';
}
export async function exportFilteredImage(img, filters, format, quality = 0.92) {
    const offscreen = document.createElement('canvas');
    renderFilteredCanvas(offscreen, img, filters, false, true);
    return new Promise((resolve, reject) => {
        offscreen.toBlob((blob) => {
            if (blob)
                resolve(blob);
            else
                reject(new Error('Gagal mengekspor gambar filter.'));
        }, format, format === 'image/png' ? undefined : quality);
    });
}
