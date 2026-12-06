export function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
            URL.revokeObjectURL(url);
            resolve(img);
        };
        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error(`Gagal memuat gambar: ${file.name}`));
        };
        img.src = url;
    });
}
export async function compressImageFile(file, options) {
    const img = await loadImageFromFile(file);
    let targetW = img.naturalWidth;
    let targetH = img.naturalHeight;
    if (options.maxDimension > 0) {
        const longest = Math.max(targetW, targetH);
        if (longest > options.maxDimension) {
            const scale = options.maxDimension / longest;
            targetW = Math.max(1, Math.round(targetW * scale));
            targetH = Math.max(1, Math.round(targetH * scale));
        }
    }
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
        throw new Error('Canvas 2D context tidak tersedia.');
    }
    // Fill white background for JPEG so transparent PNGs don't turn black
    if (options.format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => {
            if (result)
                resolve(result);
            else
                reject(new Error('Gagal mengompres gambar.'));
        }, options.format, options.format === 'image/png' ? undefined : options.quality);
    });
    return {
        blob,
        width: targetW,
        height: targetH,
    };
}
