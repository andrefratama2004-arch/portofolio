function colorDistance(r1, g1, b1, r2, g2, b2) {
    // Perceptual weighted Euclidean distance in RGB
    const dr = r1 - r2;
    const dg = g1 - g2;
    const db = b1 - b2;
    return Math.sqrt(0.299 * dr * dr + 0.587 * dg * dg + 0.114 * db * db);
}
export function sampleCornerColor(imageData) {
    const { data, width, height } = imageData;
    const sampleCoords = [
        [2, 2],
        [width - 3, 2],
        [2, height - 3],
        [width - 3, height - 3],
        [Math.floor(width / 2), 2],
        [2, Math.floor(height / 2)],
        [width - 3, Math.floor(height / 2)],
    ];
    let r = 0;
    let g = 0;
    let b = 0;
    let count = 0;
    for (const [cx, cy] of sampleCoords) {
        const x = Math.max(0, Math.min(width - 1, cx));
        const y = Math.max(0, Math.min(height - 1, cy));
        const idx = (y * width + x) * 4;
        if (data[idx + 3] > 20) {
            r += data[idx];
            g += data[idx + 1];
            b += data[idx + 2];
            count++;
        }
    }
    if (count === 0)
        return { r: 255, g: 255, b: 255 };
    return {
        r: Math.round(r / count),
        g: Math.round(g / count),
        b: Math.round(b / count),
    };
}
export function getPixelColor(imageData, x, y) {
    const cx = Math.max(0, Math.min(imageData.width - 1, Math.floor(x)));
    const cy = Math.max(0, Math.min(imageData.height - 1, Math.floor(y)));
    const idx = (cy * imageData.width + cx) * 4;
    return {
        r: imageData.data[idx],
        g: imageData.data[idx + 1],
        b: imageData.data[idx + 2],
    };
}
/**
 * Removes background from a copy of the source ImageData and returns a new ImageData
 * with transparent alpha where background was detected.
 */
export function removeBackground(source, options) {
    const { width, height } = source;
    const out = new ImageData(new Uint8ClampedArray(source.data), width, height);
    const data = out.data;
    const totalPixels = width * height;
    const tol = Math.max(2, options.tolerance);
    const feather = Math.max(0, options.feather);
    const maxDist = tol + feather;
    const refColor = options.targetColor ?? sampleCornerColor(source);
    if (options.mode === 'global-color') {
        for (let i = 0; i < totalPixels; i++) {
            const idx = i * 4;
            if (data[idx + 3] === 0)
                continue;
            const dist = colorDistance(data[idx], data[idx + 1], data[idx + 2], refColor.r, refColor.g, refColor.b);
            if (dist <= tol) {
                data[idx + 3] = 0;
            }
            else if (feather > 0 && dist < maxDist) {
                const ratio = (dist - tol) / feather;
                data[idx + 3] = Math.round(data[idx + 3] * ratio);
            }
        }
        return out;
    }
    // BFS flood-fill from border seeds or user magic-wand click points
    const visited = new Uint8Array(totalPixels);
    const removedMask = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;
    const enqueueIfMatches = (x, y, seedRef) => {
        if (x < 0 || x >= width || y < 0 || y >= height)
            return;
        const pos = y * width + x;
        if (visited[pos])
            return;
        const idx = pos * 4;
        const dist = colorDistance(data[idx], data[idx + 1], data[idx + 2], seedRef.r, seedRef.g, seedRef.b);
        if (dist <= maxDist) {
            visited[pos] = 1;
            queue[tail++] = pos;
        }
    };
    if (options.mode === 'magic-wand' && options.seedPoints.length > 0) {
        for (const pt of options.seedPoints) {
            const seedColor = getPixelColor(source, pt.x, pt.y);
            enqueueIfMatches(Math.floor(pt.x), Math.floor(pt.y), seedColor);
        }
    }
    else {
        // Seed from all 4 edges (step 2px for speed while catching all border regions)
        for (let x = 0; x < width; x += 2) {
            enqueueIfMatches(x, 0, refColor);
            enqueueIfMatches(x, height - 1, refColor);
        }
        for (let y = 0; y < height; y += 2) {
            enqueueIfMatches(0, y, refColor);
            enqueueIfMatches(width - 1, y, refColor);
        }
    }
    while (head < tail) {
        const pos = queue[head++];
        const idx = pos * 4;
        const pr = data[idx];
        const pg = data[idx + 1];
        const pb = data[idx + 2];
        const dist = colorDistance(pr, pg, pb, refColor.r, refColor.g, refColor.b);
        if (dist <= tol) {
            data[idx + 3] = 0;
            removedMask[pos] = 1;
        }
        else if (feather > 0 && dist < maxDist) {
            const ratio = (dist - tol) / feather;
            data[idx + 3] = Math.round(data[idx + 3] * ratio);
            removedMask[pos] = 1;
        }
        else {
            continue;
        }
        const x = pos % width;
        const y = (pos - x) / width;
        // 4-connected neighbors checked against refColor and local neighbor similarity
        const neighbors = [
            x > 0 ? pos - 1 : -1,
            x < width - 1 ? pos + 1 : -1,
            y > 0 ? pos - width : -1,
            y < height - 1 ? pos + width : -1,
        ];
        for (const nPos of neighbors) {
            if (nPos < 0 || visited[nPos])
                continue;
            const nIdx = nPos * 4;
            const nDistRef = colorDistance(data[nIdx], data[nIdx + 1], data[nIdx + 2], refColor.r, refColor.g, refColor.b);
            if (nDistRef <= maxDist) {
                visited[nPos] = 1;
                queue[tail++] = nPos;
            }
        }
    }
    // Subtle edge anti-aliasing pass on pixels touching removed background
    if (feather > 0) {
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const pos = y * width + x;
                if (removedMask[pos])
                    continue;
                const idx = pos * 4;
                if (data[idx + 3] === 0)
                    continue;
                const touchingRemoved = removedMask[pos - 1] +
                    removedMask[pos + 1] +
                    removedMask[pos - width] +
                    removedMask[pos + width];
                if (touchingRemoved >= 2) {
                    const factor = touchingRemoved === 4 ? 0.35 : touchingRemoved === 3 ? 0.55 : 0.78;
                    data[idx + 3] = Math.round(data[idx + 3] * factor);
                }
            }
        }
    }
    return out;
}
/**
 * Composites processed transparent foreground onto a chosen background preset.
 */
export function renderBgComposite(targetCanvas, foregroundData, bgPreset, customSolidColor) {
    targetCanvas.width = foregroundData.width;
    targetCanvas.height = foregroundData.height;
    const ctx = targetCanvas.getContext('2d');
    if (!ctx)
        return;
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    if (bgPreset.type === 'solid') {
        ctx.fillStyle = customSolidColor ?? bgPreset.value;
        ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    }
    else if (bgPreset.type === 'gradient') {
        const grad = ctx.createLinearGradient(0, 0, targetCanvas.width, targetCanvas.height);
        if (bgPreset.id === 'grad-indigo') {
            grad.addColorStop(0, '#6366f1');
            grad.addColorStop(1, '#ec4899');
        }
        else if (bgPreset.id === 'grad-sunset') {
            grad.addColorStop(0, '#f97316');
            grad.addColorStop(1, '#facc15');
        }
        else {
            grad.addColorStop(0, '#0ea5e9');
            grad.addColorStop(1, '#10b981');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);
    }
    // Draw foreground on top using an offscreen canvas so alpha blending works properly
    const fgCanvas = document.createElement('canvas');
    fgCanvas.width = foregroundData.width;
    fgCanvas.height = foregroundData.height;
    const fgCtx = fgCanvas.getContext('2d');
    if (fgCtx) {
        fgCtx.putImageData(foregroundData, 0, 0);
        ctx.drawImage(fgCanvas, 0, 0);
    }
}
