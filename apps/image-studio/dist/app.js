import { BG_PRESETS, CROP_PRESETS, DEFAULT_FILTERS, FILTER_PRESETS, downloadBlob, formatBytes, getExtensionForFormat, } from './types.js';
import { getPixelColor, removeBackground, renderBgComposite, sampleCornerColor, } from './bgRemover.js';
import { compressImageFile, loadImageFromFile } from './compressor.js';
import { exportCroppedImage, renderCroppedCanvas, } from './cropper.js';
import { exportFilteredImage, renderFilteredCanvas } from './filters.js';
// ---------- Utility DOM helpers ----------
function $(id) {
    const el = document.getElementById(id);
    if (!el)
        throw new Error(`Element #${id} tidak ditemukan`);
    return el;
}
let toastTimeout = null;
function showToast(message, type = 'info') {
    const toast = $('toast');
    toast.textContent = message;
    toast.className = `toast show toast-${type}`;
    if (toastTimeout)
        window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
        toast.classList.remove('show');
    }, 2800);
}
// ---------- Built-in Demo Sample Generator ----------
function createSampleImageFile() {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    // Clean light studio background (ideal for testing BG remover)
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(0, 0, 900, 900);
    // Decorative subject: stylish camera / badge illustration
    ctx.save();
    ctx.translate(450, 450);
    // Drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
    ctx.beginPath();
    ctx.ellipse(0, 260, 210, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    // Main body
    const bodyGrad = ctx.createLinearGradient(-220, -160, 220, 180);
    bodyGrad.addColorStop(0, '#4f46e5');
    bodyGrad.addColorStop(1, '#ec4899');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(-220, -140, 440, 320, 46);
    ctx.fill();
    // Top viewfinder bump
    ctx.fillStyle = '#312e81';
    ctx.beginPath();
    ctx.roundRect(-90, -200, 180, 75, 24);
    ctx.fill();
    // Shutter button
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(110, -172, 64, 34, 12);
    ctx.fill();
    // Outer lens ring
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 20, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 10;
    ctx.stroke();
    // Inner glass lens
    const lensGrad = ctx.createRadialGradient(-25, -10, 10, 0, 20, 92);
    lensGrad.addColorStop(0, '#38bdf8');
    lensGrad.addColorStop(0.55, '#1e3a8a');
    lensGrad.addColorStop(1, '#020617');
    ctx.fillStyle = lensGrad;
    ctx.beginPath();
    ctx.arc(0, 20, 86, 0, Math.PI * 2);
    ctx.fill();
    // Lens glare
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(-28, -8, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(18, 42, 8, 0, Math.PI * 2);
    ctx.fill();
    // Flash dot
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(-150, -78, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return new Promise((resolve) => {
        canvas.toBlob((blob) => {
            resolve(new File([blob], 'sample-studio.png', { type: 'image/png' }));
        }, 'image/png');
    });
}
// ============================================================
// TAB NAVIGATION
// ============================================================
let activeTab = 'bg-remover';
function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.querySelectorAll('.studio-panel').forEach((panel) => {
        panel.classList.toggle('active', panel.id === `panel-${tab}`);
    });
}
const bgState = {
    sourceImg: null,
    sourceData: null,
    processedData: null,
    fileName: 'image',
    mode: 'flood-edge',
    tolerance: 32,
    feather: 10,
    seedPoints: [],
    targetColor: null,
    selectedPreset: BG_PRESETS[0],
    customColor: '#ffffff',
    splitPercent: 50,
};
function updateBgSplitView() {
    const afterWrap = $('bg-after-wrap');
    const divider = $('bg-split-divider');
    afterWrap.style.clipPath = `inset(0 0 0 ${bgState.splitPercent}%)`;
    divider.style.left = `${bgState.splitPercent}%`;
}
function runBgRemoval() {
    if (!bgState.sourceData)
        return;
    bgState.processedData = removeBackground(bgState.sourceData, {
        mode: bgState.mode,
        tolerance: bgState.tolerance,
        feather: bgState.feather,
        seedPoints: bgState.seedPoints,
        targetColor: bgState.targetColor,
    });
    const afterCanvas = $('bg-canvas-after');
    renderBgComposite(afterCanvas, bgState.processedData, bgState.selectedPreset, bgState.selectedPreset.type === 'solid' ? bgState.selectedPreset.value : undefined);
    // Update sampled color chip
    const ref = bgState.targetColor ?? sampleCornerColor(bgState.sourceData);
    const chip = $('bg-detected-color');
    chip.style.background = `rgb(${ref.r}, ${ref.g}, ${ref.b})`;
}
async function loadBgImage(file) {
    try {
        const img = await loadImageFromFile(file);
        bgState.sourceImg = img;
        bgState.fileName = file.name.replace(/\.[^.]+$/, '');
        bgState.seedPoints = [];
        // Cap working size at 1400px for smooth real-time BFS performance
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const beforeCanvas = $('bg-canvas-before');
        beforeCanvas.width = w;
        beforeCanvas.height = h;
        const ctx = beforeCanvas.getContext('2d');
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        bgState.sourceData = ctx.getImageData(0, 0, w, h);
        bgState.targetColor = sampleCornerColor(bgState.sourceData);
        $('bg-empty-state').classList.add('hidden');
        $('bg-workspace').classList.remove('hidden');
        $('bg-dimensions').textContent = `${img.naturalWidth} × ${img.naturalHeight} px`;
        runBgRemoval();
        updateBgSplitView();
        showToast(`Berhasil memuat "${file.name}"`, 'success');
    }
    catch (err) {
        showToast(err.message, 'error');
    }
}
function initBgRemover() {
    const fileInput = $('bg-file-input');
    const dropzone = $('bg-dropzone');
    dropzone.addEventListener('click', () => fileInput.click());
    $('bg-change-btn').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (file)
            loadBgImage(file);
        fileInput.value = '';
    });
    // Drag and drop
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        const file = e.dataTransfer?.files?.[0];
        if (file && file.type.startsWith('image/'))
            loadBgImage(file);
    });
    // Sample button
    $('bg-sample-btn').addEventListener('click', async (e) => {
        e.stopPropagation();
        const sample = await createSampleImageFile();
        await loadBgImage(sample);
    });
    // Mode buttons
    document.querySelectorAll('[data-bg-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
            bgState.mode = btn.dataset.bgMode;
            document
                .querySelectorAll('[data-bg-mode]')
                .forEach((b) => b.classList.toggle('active', b === btn));
            const hint = $('bg-wand-hint');
            hint.classList.toggle('hidden', bgState.mode !== 'magic-wand');
            if (bgState.mode !== 'magic-wand') {
                bgState.seedPoints = [];
            }
            runBgRemoval();
        });
    });
    // Tolerance & Feather sliders
    const tolInput = $('bg-tolerance');
    const tolVal = $('bg-tolerance-val');
    tolInput.addEventListener('input', () => {
        bgState.tolerance = Number(tolInput.value);
        tolVal.textContent = String(bgState.tolerance);
        runBgRemoval();
    });
    const featherInput = $('bg-feather');
    const featherVal = $('bg-feather-val');
    featherInput.addEventListener('input', () => {
        bgState.feather = Number(featherInput.value);
        featherVal.textContent = `${bgState.feather} px`;
        runBgRemoval();
    });
    // Before/After split slider
    const splitInput = $('bg-split-range');
    splitInput.addEventListener('input', () => {
        bgState.splitPercent = Number(splitInput.value);
        updateBgSplitView();
    });
    // Click on canvas to pick color or magic wand seed
    const stage = $('bg-compare-stage');
    stage.addEventListener('click', (e) => {
        if (!bgState.sourceData)
            return;
        const canvas = $('bg-canvas-before');
        const rect = canvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0)
            return;
        const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
        const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
        if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height)
            return;
        bgState.targetColor = getPixelColor(bgState.sourceData, x, y);
        if (bgState.mode === 'magic-wand') {
            bgState.seedPoints.push({ x, y });
        }
        runBgRemoval();
        showToast('Warna latar belakang dipilih dari titik klik!', 'info');
    });
    // Reset seeds
    $('bg-reset-btn').addEventListener('click', () => {
        if (!bgState.sourceData)
            return;
        bgState.seedPoints = [];
        bgState.targetColor = sampleCornerColor(bgState.sourceData);
        bgState.tolerance = 32;
        bgState.feather = 10;
        tolInput.value = '32';
        tolVal.textContent = '32';
        featherInput.value = '10';
        featherVal.textContent = '10 px';
        runBgRemoval();
        showToast('Pengaturan dihapus ke default', 'info');
    });
    // Render background preset swatches
    const presetGrid = $('bg-preset-grid');
    presetGrid.innerHTML = '';
    BG_PRESETS.forEach((preset, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `bg-swatch-btn${idx === 0 ? ' active' : ''}`;
        btn.title = preset.label;
        btn.innerHTML = `<span class="swatch-dot" style="background: ${preset.swatch}"></span><span class="swatch-label">${preset.label}</span>`;
        btn.addEventListener('click', () => {
            bgState.selectedPreset = preset;
            presetGrid
                .querySelectorAll('.bg-swatch-btn')
                .forEach((b) => b.classList.toggle('active', b === btn));
            if (bgState.processedData) {
                renderBgComposite($('bg-canvas-after'), bgState.processedData, preset);
            }
        });
        presetGrid.appendChild(btn);
    });
    // Custom color picker
    const customPicker = $('bg-custom-color');
    customPicker.addEventListener('input', () => {
        bgState.customColor = customPicker.value;
        bgState.selectedPreset = {
            id: 'custom',
            label: 'Kustom',
            type: 'solid',
            value: customPicker.value,
            swatch: customPicker.value,
        };
        presetGrid.querySelectorAll('.bg-swatch-btn').forEach((b) => b.classList.remove('active'));
        if (bgState.processedData) {
            renderBgComposite($('bg-canvas-after'), bgState.processedData, bgState.selectedPreset, bgState.customColor);
        }
    });
    // Download PNG
    $('bg-download-btn').addEventListener('click', () => {
        if (!bgState.processedData) {
            showToast('Upload gambar dulu ya!', 'error');
            return;
        }
        const afterCanvas = $('bg-canvas-after');
        afterCanvas.toBlob((blob) => {
            if (!blob)
                return;
            downloadBlob(blob, `${bgState.fileName}-nobg.png`);
            showToast('Gambar berhasil diunduh (PNG)!', 'success');
        }, 'image/png');
    });
}
// ============================================================
// MODULE 2: BATCH COMPRESSOR & CONVERTER
// ============================================================
let batchItems = [];
let compFormat = 'image/webp';
let compQuality = 0.8;
let compMaxDim = 1920;
function updateBatchStats() {
    const totalOrig = batchItems.reduce((acc, it) => acc + it.originalSize, 0);
    const totalComp = batchItems.reduce((acc, it) => acc + (it.compressedSize || it.originalSize), 0);
    const saved = Math.max(0, totalOrig - totalComp);
    const pct = totalOrig > 0 ? Math.round((saved / totalOrig) * 100) : 0;
    $('comp-count').textContent = `${batchItems.length} file`;
    $('comp-orig-total').textContent = formatBytes(totalOrig);
    $('comp-new-total').textContent = formatBytes(totalComp);
    $('comp-saved-badge').textContent = totalOrig > 0 ? `Hemat ${pct}%` : 'Hemat 0%';
}
function renderBatchList() {
    const list = $('comp-list');
    const empty = $('comp-empty');
    const downloadAllBtn = $('comp-download-all');
    if (batchItems.length === 0) {
        list.innerHTML = '';
        empty.classList.remove('hidden');
        downloadAllBtn.disabled = true;
        updateBatchStats();
        return;
    }
    empty.classList.add('hidden');
    downloadAllBtn.disabled = !batchItems.some((i) => i.status === 'done');
    list.innerHTML = '';
    batchItems.forEach((item) => {
        const diffPct = item.status === 'done' && item.originalSize > 0
            ? Math.round(((item.originalSize - item.compressedSize) / item.originalSize) * 100)
            : 0;
        const card = document.createElement('div');
        card.className = 'batch-item';
        card.innerHTML = `
      <img class="batch-thumb" src="${item.previewUrl}" alt="${item.name}" />
      <div class="batch-info">
        <div class="batch-name" title="${item.name}">${item.name}</div>
        <div class="batch-meta">
          <span>Asli: ${formatBytes(item.originalSize)}</span>
          ${item.status === 'done'
            ? `<span>→ <strong>${formatBytes(item.compressedSize)}</strong> (${item.outputWidth}×${item.outputHeight})</span>
                 <span class="badge ${diffPct >= 0 ? 'badge-green' : 'badge-amber'}">${diffPct >= 0 ? `-${diffPct}%` : `+${Math.abs(diffPct)}%`}</span>`
            : `<span class="badge badge-muted">${item.status === 'processing' ? 'Memproses...' : 'Menunggu'}</span>`}
        </div>
      </div>
      <div class="batch-actions">
        <button type="button" class="btn btn-sm btn-primary" data-dl="${item.id}" ${item.status !== 'done' ? 'disabled' : ''}>Unduh</button>
        <button type="button" class="btn btn-sm btn-ghost" data-rm="${item.id}" title="Hapus">✕</button>
      </div>
    `;
        list.appendChild(card);
    });
    list.querySelectorAll('[data-dl]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const item = batchItems.find((i) => i.id === btn.dataset.dl);
            if (item?.compressedBlob) {
                const base = item.name.replace(/\.[^.]+$/, '');
                downloadBlob(item.compressedBlob, `${base}-compressed.${item.outputExt}`);
            }
        });
    });
    list.querySelectorAll('[data-rm]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const idx = batchItems.findIndex((i) => i.id === btn.dataset.rm);
            if (idx >= 0) {
                URL.revokeObjectURL(batchItems[idx].previewUrl);
                batchItems.splice(idx, 1);
                renderBatchList();
            }
        });
    });
    updateBatchStats();
}
async function processAllBatchItems() {
    if (batchItems.length === 0)
        return;
    for (const item of batchItems) {
        item.status = 'processing';
        renderBatchList();
        try {
            const res = await compressImageFile(item.file, {
                format: compFormat,
                quality: compQuality,
                maxDimension: compMaxDim,
            });
            item.compressedBlob = res.blob;
            item.compressedSize = res.blob.size;
            item.outputWidth = res.width;
            item.outputHeight = res.height;
            item.outputExt = getExtensionForFormat(compFormat);
            item.status = 'done';
        }
        catch {
            item.status = 'error';
        }
        renderBatchList();
    }
}
async function addBatchFiles(files) {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
        showToast('Pilih file gambar (JPG, PNG, WebP)', 'error');
        return;
    }
    for (const file of imageFiles) {
        batchItems.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            file,
            name: file.name,
            originalSize: file.size,
            originalWidth: 0,
            originalHeight: 0,
            previewUrl: URL.createObjectURL(file),
            compressedBlob: null,
            compressedSize: 0,
            outputWidth: 0,
            outputHeight: 0,
            outputExt: getExtensionForFormat(compFormat),
            status: 'pending',
        });
    }
    renderBatchList();
    await processAllBatchItems();
    showToast(`${imageFiles.length} gambar selesai dikompres!`, 'success');
}
function initCompressor() {
    const input = $('comp-file-input');
    const dropzone = $('comp-dropzone');
    dropzone.addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
        if (input.files && input.files.length > 0) {
            addBatchFiles(input.files);
        }
        input.value = '';
    });
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer?.files)
            addBatchFiles(e.dataTransfer.files);
    });
    const formatSelect = $('comp-format');
    formatSelect.addEventListener('change', () => {
        compFormat = formatSelect.value;
        processAllBatchItems();
    });
    const qualityInput = $('comp-quality');
    const qualityVal = $('comp-quality-val');
    qualityInput.addEventListener('input', () => {
        compQuality = Number(qualityInput.value) / 100;
        qualityVal.textContent = `${qualityInput.value}%`;
    });
    qualityInput.addEventListener('change', () => processAllBatchItems());
    const maxDimSelect = $('comp-max-dim');
    maxDimSelect.addEventListener('change', () => {
        compMaxDim = Number(maxDimSelect.value);
        processAllBatchItems();
    });
    $('comp-clear-all').addEventListener('click', () => {
        batchItems.forEach((i) => URL.revokeObjectURL(i.previewUrl));
        batchItems = [];
        renderBatchList();
    });
    $('comp-download-all').addEventListener('click', () => {
        const doneItems = batchItems.filter((i) => i.status === 'done' && i.compressedBlob);
        if (doneItems.length === 0)
            return;
        doneItems.forEach((item, idx) => {
            setTimeout(() => {
                const base = item.name.replace(/\.[^.]+$/, '');
                downloadBlob(item.compressedBlob, `${base}-compressed.${item.outputExt}`);
            }, idx * 220);
        });
        showToast(`Mengunduh ${doneItems.length} gambar...`, 'success');
    });
}
// ============================================================
// MODULE 3: SOCIAL CROP & RESIZE
// ============================================================
let cropImg = null;
let cropFileName = 'cropped-image';
const cropState = {
    preset: CROP_PRESETS[0],
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    flipH: false,
    flipV: false,
    showGrid: true,
};
function redrawCrop() {
    if (!cropImg)
        return;
    const canvas = $('crop-canvas');
    renderCroppedCanvas(canvas, cropImg, cropState, false);
    $('crop-output-size').textContent = `${cropState.preset.width} × ${cropState.preset.height} px (${cropState.preset.badge})`;
}
async function loadCropImage(file) {
    try {
        cropImg = await loadImageFromFile(file);
        cropFileName = file.name.replace(/\.[^.]+$/, '');
        cropState.zoom = 1;
        cropState.offsetX = 0;
        cropState.offsetY = 0;
        cropState.rotation = 0;
        cropState.flipH = false;
        cropState.flipV = false;
        $('crop-zoom').value = '100';
        $('crop-zoom-val').textContent = '100%';
        $('crop-empty-state').classList.add('hidden');
        $('crop-workspace').classList.remove('hidden');
        redrawCrop();
        showToast(`Gambar "${file.name}" siap di-crop`, 'success');
    }
    catch (err) {
        showToast(err.message, 'error');
    }
}
function initCropper() {
    const input = $('crop-file-input');
    const dropzone = $('crop-dropzone');
    dropzone.addEventListener('click', () => input.click());
    $('crop-change-btn').addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
        const f = input.files?.[0];
        if (f)
            loadCropImage(f);
        input.value = '';
    });
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        const f = e.dataTransfer?.files?.[0];
        if (f && f.type.startsWith('image/'))
            loadCropImage(f);
    });
    $('crop-sample-btn').addEventListener('click', async (e) => {
        e.stopPropagation();
        await loadCropImage(await createSampleImageFile());
    });
    // Render preset buttons
    const presetWrap = $('crop-preset-list');
    presetWrap.innerHTML = '';
    CROP_PRESETS.forEach((preset, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `preset-chip${idx === 0 ? ' active' : ''}`;
        btn.innerHTML = `<span>${preset.label}</span><small>${preset.badge}</small>`;
        btn.addEventListener('click', () => {
            cropState.preset = preset;
            cropState.offsetX = 0;
            cropState.offsetY = 0;
            presetWrap
                .querySelectorAll('.preset-chip')
                .forEach((b) => b.classList.toggle('active', b === btn));
            redrawCrop();
        });
        presetWrap.appendChild(btn);
    });
    // Zoom slider
    const zoomInput = $('crop-zoom');
    const zoomVal = $('crop-zoom-val');
    zoomInput.addEventListener('input', () => {
        cropState.zoom = Number(zoomInput.value) / 100;
        zoomVal.textContent = `${zoomInput.value}%`;
        redrawCrop();
    });
    // Rotate & flip
    $('crop-rotate-btn').addEventListener('click', () => {
        cropState.rotation = (cropState.rotation + 90) % 360;
        redrawCrop();
    });
    $('crop-flip-h-btn').addEventListener('click', () => {
        cropState.flipH = !cropState.flipH;
        redrawCrop();
    });
    $('crop-flip-v-btn').addEventListener('click', () => {
        cropState.flipV = !cropState.flipV;
        redrawCrop();
    });
    $('crop-reset-btn').addEventListener('click', () => {
        cropState.zoom = 1;
        cropState.offsetX = 0;
        cropState.offsetY = 0;
        cropState.rotation = 0;
        cropState.flipH = false;
        cropState.flipV = false;
        zoomInput.value = '100';
        zoomVal.textContent = '100%';
        redrawCrop();
    });
    // Drag-to-pan on crop canvas
    const canvas = $('crop-canvas');
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const startDrag = (clientX, clientY) => {
        dragging = true;
        lastX = clientX;
        lastY = clientY;
        canvas.style.cursor = 'grabbing';
    };
    const moveDrag = (clientX, clientY) => {
        if (!dragging || !cropImg)
            return;
        const dx = clientX - lastX;
        const dy = clientY - lastY;
        lastX = clientX;
        lastY = clientY;
        const rect = canvas.getBoundingClientRect();
        const sensitivity = 2.4;
        cropState.offsetX = Math.max(-1, Math.min(1, cropState.offsetX + (dx / rect.width) * sensitivity));
        cropState.offsetY = Math.max(-1, Math.min(1, cropState.offsetY + (dy / rect.height) * sensitivity));
        redrawCrop();
    };
    const endDrag = () => {
        dragging = false;
        canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('mousedown', (e) => startDrag(e.clientX, e.clientY));
    window.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));
    window.addEventListener('mouseup', endDrag);
    canvas.addEventListener('touchstart', (e) => {
        if (e.touches[0])
            startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
        if (e.touches[0])
            moveDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    canvas.addEventListener('touchend', endDrag);
    // Download cropped image
    $('crop-download-btn').addEventListener('click', async () => {
        if (!cropImg)
            return;
        const format = $('crop-format').value;
        const blob = await exportCroppedImage(cropImg, cropState, format, 0.92);
        const ext = getExtensionForFormat(format);
        downloadBlob(blob, `${cropFileName}-${cropState.preset.id}.${ext}`);
        showToast(`Hasil crop (${cropState.preset.width}×${cropState.preset.height}) diunduh!`, 'success');
    });
}
// ============================================================
// MODULE 4: FILTER & COLOR GRADING
// ============================================================
let filterImg = null;
let filterFileName = 'filtered-image';
let filterValues = { ...DEFAULT_FILTERS };
let showOriginalFilter = false;
function syncFilterSlidersUI() {
    $('flt-brightness').value = String(filterValues.brightness);
    $('flt-brightness-val').textContent = `${filterValues.brightness}%`;
    $('flt-contrast').value = String(filterValues.contrast);
    $('flt-contrast-val').textContent = `${filterValues.contrast}%`;
    $('flt-saturate').value = String(filterValues.saturate);
    $('flt-saturate-val').textContent = `${filterValues.saturate}%`;
    $('flt-sepia').value = String(filterValues.sepia);
    $('flt-sepia-val').textContent = `${filterValues.sepia}%`;
    $('flt-hue').value = String(filterValues.hueRotate);
    $('flt-hue-val').textContent = `${filterValues.hueRotate}°`;
    $('flt-blur').value = String(filterValues.blur);
    $('flt-blur-val').textContent = `${filterValues.blur} px`;
}
function redrawFilter() {
    if (!filterImg)
        return;
    const canvas = $('flt-canvas');
    renderFilteredCanvas(canvas, filterImg, filterValues, showOriginalFilter, false);
}
async function loadFilterImage(file) {
    try {
        filterImg = await loadImageFromFile(file);
        filterFileName = file.name.replace(/\.[^.]+$/, '');
        filterValues = { ...DEFAULT_FILTERS };
        syncFilterSlidersUI();
        $('flt-empty-state').classList.add('hidden');
        $('flt-workspace').classList.remove('hidden');
        redrawFilter();
        showToast(`Gambar "${file.name}" dimuat di Filter Studio`, 'success');
    }
    catch (err) {
        showToast(err.message, 'error');
    }
}
function initFilters() {
    const input = $('flt-file-input');
    const dropzone = $('flt-dropzone');
    dropzone.addEventListener('click', () => input.click());
    $('flt-change-btn').addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
        const f = input.files?.[0];
        if (f)
            loadFilterImage(f);
        input.value = '';
    });
    dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        const f = e.dataTransfer?.files?.[0];
        if (f && f.type.startsWith('image/'))
            loadFilterImage(f);
    });
    $('flt-sample-btn').addEventListener('click', async (e) => {
        e.stopPropagation();
        await loadFilterImage(await createSampleImageFile());
    });
    // Render filter preset chips
    const presetList = $('flt-preset-list');
    presetList.innerHTML = '';
    FILTER_PRESETS.forEach((preset, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `preset-chip${idx === 0 ? ' active' : ''}`;
        btn.textContent = preset.label;
        btn.addEventListener('click', () => {
            filterValues = { ...preset.values };
            presetList
                .querySelectorAll('.preset-chip')
                .forEach((b) => b.classList.toggle('active', b === btn));
            syncFilterSlidersUI();
            redrawFilter();
        });
        presetList.appendChild(btn);
    });
    // Bind sliders
    const bindSlider = (id, key, suffix) => {
        const el = $(id);
        const valEl = $(`${id}-val`);
        el.addEventListener('input', () => {
            filterValues[key] = Number(el.value);
            valEl.textContent = `${el.value}${suffix}`;
            redrawFilter();
        });
    };
    bindSlider('flt-brightness', 'brightness', '%');
    bindSlider('flt-contrast', 'contrast', '%');
    bindSlider('flt-saturate', 'saturate', '%');
    bindSlider('flt-sepia', 'sepia', '%');
    bindSlider('flt-hue', 'hueRotate', '°');
    bindSlider('flt-blur', 'blur', ' px');
    // Hold to compare original
    const cmpBtn = $('flt-compare-btn');
    const showOrig = () => {
        showOriginalFilter = true;
        redrawFilter();
    };
    const hideOrig = () => {
        showOriginalFilter = false;
        redrawFilter();
    };
    cmpBtn.addEventListener('mousedown', showOrig);
    cmpBtn.addEventListener('mouseup', hideOrig);
    cmpBtn.addEventListener('mouseleave', hideOrig);
    cmpBtn.addEventListener('touchstart', showOrig, { passive: true });
    cmpBtn.addEventListener('touchend', hideOrig);
    // Reset
    $('flt-reset-btn').addEventListener('click', () => {
        filterValues = { ...DEFAULT_FILTERS };
        presetList
            .querySelectorAll('.preset-chip')
            .forEach((b, i) => b.classList.toggle('active', i === 0));
        syncFilterSlidersUI();
        redrawFilter();
    });
    // Download
    $('flt-download-btn').addEventListener('click', async () => {
        if (!filterImg)
            return;
        const format = $('flt-format').value;
        const blob = await exportFilteredImage(filterImg, filterValues, format, 0.92);
        const ext = getExtensionForFormat(format);
        downloadBlob(blob, `${filterFileName}-edited.${ext}`);
        showToast('Gambar hasil filter berhasil diunduh!', 'success');
    });
}
// ============================================================
// BOOTSTRAP
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            switchTab(btn.dataset.tab);
        });
    });
    initBgRemover();
    initCompressor();
    initCropper();
    initFilters();
    switchTab(activeTab);
});
