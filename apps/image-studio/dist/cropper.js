export function renderCroppedCanvas(canvas, img, state, exportMode = false) {
    const { width: outW, height: outH } = state.preset;
    // In preview mode, cap canvas resolution for crisp, snappy 60fps interaction
    const maxPreview = 720;
    const scalePreview = exportMode
        ? 1
        : Math.min(1, maxPreview / Math.max(outW, outH));
    const cw = Math.round(outW * scalePreview);
    const ch = Math.round(outH * scalePreview);
    if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx)
        return;
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, cw, ch);
    const isRotated90 = state.rotation % 180 !== 0;
    const effImgW = isRotated90 ? img.naturalHeight : img.naturalWidth;
    const effImgH = isRotated90 ? img.naturalWidth : img.naturalHeight;
    // Cover-fit scale so image fills the crop frame at zoom = 1
    const baseScale = Math.max(cw / effImgW, ch / effImgH);
    const drawScale = baseScale * state.zoom;
    const drawnW = effImgW * drawScale;
    const drawnH = effImgH * drawScale;
    const maxPanX = Math.max(0, (drawnW - cw) / 2);
    const maxPanY = Math.max(0, (drawnH - ch) / 2);
    const tx = cw / 2 + state.offsetX * maxPanX;
    const ty = ch / 2 + state.offsetY * maxPanY;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate((state.rotation * Math.PI) / 180);
    ctx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const rawW = img.naturalWidth * drawScale;
    const rawH = img.naturalHeight * drawScale;
    ctx.drawImage(img, -rawW / 2, -rawH / 2, rawW, rawH);
    ctx.restore();
    // Rule-of-thirds overlay in preview mode only
    if (!exportMode && state.showGrid) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cw / 3, 0);
        ctx.lineTo(cw / 3, ch);
        ctx.moveTo((cw * 2) / 3, 0);
        ctx.lineTo((cw * 2) / 3, ch);
        ctx.moveTo(0, ch / 3);
        ctx.lineTo(cw, ch / 3);
        ctx.moveTo(0, (ch * 2) / 3);
        ctx.lineTo(cw, (ch * 2) / 3);
        ctx.stroke();
        ctx.restore();
    }
}
export async function exportCroppedImage(img, state, format, quality = 0.92) {
    const offscreen = document.createElement('canvas');
    renderCroppedCanvas(offscreen, img, state, true);
    return new Promise((resolve, reject) => {
        offscreen.toBlob((blob) => {
            if (blob)
                resolve(blob);
            else
                reject(new Error('Gagal mengekspor gambar crop.'));
        }, format, format === 'image/png' ? undefined : quality);
    });
}
