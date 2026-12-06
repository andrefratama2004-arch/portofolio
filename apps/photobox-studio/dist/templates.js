export const FILTER_CSS = {
    none: "none",
    bw: "grayscale(100%) contrast(1.12)",
    vintage: "sepia(38%) contrast(1.06) saturate(1.15) brightness(0.98)",
    pastel: "brightness(1.08) contrast(0.92) saturate(1.18)",
    cool: "hue-rotate(-10deg) saturate(1.12) contrast(1.05)",
    vivid: "contrast(1.14) saturate(1.38)",
};
export const LAYOUT_SHOT_COUNT = {
    strip4: 4,
    grid2x2: 4,
    hero13: 4,
    strip3: 3,
    polaroid2: 2,
};
export const TEMPLATES = [
    {
        id: "minimalist",
        name: "Minimalist White",
        swatch: "linear-gradient(135deg, #ffffff, #e2e8f0)",
        bgType: "solid",
        bgColors: ["#f8fafc", "#f8fafc"],
        textColor: "#0f172a",
        subTextColor: "#64748b",
        frameBorder: "rgba(15, 23, 42, 0.08)",
        accentColor: "#0f172a",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        decor: "clean",
    },
    {
        id: "obsidian",
        name: "Midnight Obsidian",
        swatch: "linear-gradient(135deg, #0f172a, #1e293b)",
        bgType: "gradient",
        bgColors: ["#090d16", "#131c31"],
        textColor: "#f8fafc",
        subTextColor: "#94a3b8",
        frameBorder: "rgba(255, 255, 255, 0.16)",
        accentColor: "#38bdf8",
        fontFamily: "'JetBrains Mono', monospace",
        decor: "clean",
    },
    {
        id: "film35",
        name: "Retro Film 35mm",
        swatch: "linear-gradient(135deg, #18181b, #d97706)",
        bgType: "solid",
        bgColors: ["#121214", "#121214"],
        textColor: "#fbbf24",
        subTextColor: "#a1a1aa",
        frameBorder: "rgba(251, 191, 36, 0.3)",
        accentColor: "#f59e0b",
        fontFamily: "'JetBrains Mono', monospace",
        decor: "film",
    },
    {
        id: "checkered",
        name: "Papan Catur Korea",
        swatch: "repeating-conic-gradient(#111827 0% 25%, #f8fafc 0% 50%) 50% / 10px 10px",
        bgType: "solid",
        bgColors: ["#f8fafc", "#f8fafc"],
        textColor: "#0f172a",
        subTextColor: "#475569",
        frameBorder: "#0f172a",
        accentColor: "#ef4444",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        decor: "checkered",
    },
    {
        id: "matcha",
        name: "Pastel Matcha",
        swatch: "linear-gradient(135deg, #d9f99d, #86efac)",
        bgType: "gradient",
        bgColors: ["#ecfccb", "#d1fae5"],
        textColor: "#14532d",
        subTextColor: "#3f6212",
        frameBorder: "rgba(20, 83, 45, 0.16)",
        accentColor: "#15803d",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        decor: "matcha",
    },
    {
        id: "sakura",
        name: "Blush Sakura",
        swatch: "linear-gradient(135deg, #fbcfe8, #f472b6)",
        bgType: "gradient",
        bgColors: ["#fdf2f8", "#fce7f3"],
        textColor: "#831843",
        subTextColor: "#be185d",
        frameBorder: "rgba(190, 24, 93, 0.18)",
        accentColor: "#ec4899",
        fontFamily: "'Playfair Display', serif",
        decor: "sakura",
    },
    {
        id: "cyber",
        name: "Cyber Neon",
        swatch: "linear-gradient(135deg, #6366f1, #06b6d4)",
        bgType: "gradient",
        bgColors: ["#09071a", "#0d1b2a"],
        textColor: "#38bdf8",
        subTextColor: "#a5b4fc",
        frameBorder: "rgba(56, 189, 248, 0.65)",
        accentColor: "#818cf8",
        fontFamily: "'JetBrains Mono', monospace",
        decor: "cyber",
    },
    {
        id: "galaxy",
        name: "Cosmic Galaxy",
        swatch: "linear-gradient(135deg, #1e1b4b, #9333ea, #0284c7)",
        bgType: "gradient",
        bgColors: ["#090518", "#1e1042"],
        textColor: "#e0e7ff",
        subTextColor: "#c4b5fd",
        frameBorder: "rgba(196, 181, 253, 0.45)",
        accentColor: "#a855f7",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        decor: "galaxy",
    },
    {
        id: "sunset",
        name: "Sunset Y2K",
        swatch: "linear-gradient(135deg, #fb923c, #c084fc)",
        bgType: "gradient",
        bgColors: ["#fed7aa", "#e9d5ff"],
        textColor: "#4c1d95",
        subTextColor: "#7c2d12",
        frameBorder: "rgba(124, 58, 237, 0.25)",
        accentColor: "#9333ea",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        decor: "y2k",
    },
    {
        id: "comic",
        name: "Comic Pop Art",
        swatch: "linear-gradient(135deg, #facc15, #ef4444)",
        bgType: "solid",
        bgColors: ["#fde047", "#fde047"],
        textColor: "#09090b",
        subTextColor: "#b91c1c",
        frameBorder: "#09090b",
        accentColor: "#ef4444",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        decor: "comic",
    },
    {
        id: "washitape",
        name: "Polaroid Washi Tape",
        swatch: "linear-gradient(135deg, #fef3c7, #93c5fd)",
        bgType: "solid",
        bgColors: ["#faf6ed", "#faf6ed"],
        textColor: "#334155",
        subTextColor: "#64748b",
        frameBorder: "rgba(51, 65, 85, 0.16)",
        accentColor: "#60a5fa",
        fontFamily: "'Playfair Display', serif",
        decor: "washitape",
    },
    {
        id: "newspaper",
        name: "Koran Vintage",
        swatch: "linear-gradient(135deg, #f5f0e1, #d6cbb5)",
        bgType: "solid",
        bgColors: ["#f3ede0", "#f3ede0"],
        textColor: "#1c1917",
        subTextColor: "#57534e",
        frameBorder: "#292524",
        accentColor: "#292524",
        fontFamily: "'Playfair Display', serif",
        decor: "newspaper",
    },
];
export function drawTemplateDecor(ctx, tpl, width, height) {
    ctx.save();
    if (tpl.decor === "film") {
        ctx.fillStyle = "#27272a";
        const holeW = 14;
        const holeH = 22;
        for (let y = 24; y < height - 24; y += 44) {
            ctx.beginPath();
            ctx.roundRect(10, y, holeW, holeH, 4);
            ctx.roundRect(width - 10 - holeW, y, holeW, holeH, 4);
            ctx.fill();
        }
    }
    else if (tpl.decor === "checkered") {
        const sq = 16;
        ctx.fillStyle = "#0f172a";
        for (let x = 0; x < width; x += sq) {
            for (let y = 0; y < height; y += sq) {
                const isBorder = x < sq || x >= width - sq || y < sq || y >= height - sq;
                if (isBorder && (Math.floor(x / sq) + Math.floor(y / sq)) % 2 === 0) {
                    ctx.fillRect(x, y, sq, sq);
                }
            }
        }
    }
    else if (tpl.decor === "galaxy") {
        // Nebula pendar + bintang kecil
        const neb = ctx.createRadialGradient(width * 0.25, height * 0.2, 10, width * 0.25, height * 0.2, width * 0.65);
        neb.addColorStop(0, "rgba(168, 85, 247, 0.28)");
        neb.addColorStop(1, "rgba(9, 5, 24, 0)");
        ctx.fillStyle = neb;
        ctx.fillRect(0, 0, width, height);
        const neb2 = ctx.createRadialGradient(width * 0.8, height * 0.78, 10, width * 0.8, height * 0.78, width * 0.6);
        neb2.addColorStop(0, "rgba(56, 189, 248, 0.24)");
        neb2.addColorStop(1, "rgba(9, 5, 24, 0)");
        ctx.fillStyle = neb2;
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
        for (let i = 0; i < 42; i++) {
            const sx = ((i * 97) % (width - 16)) + 8;
            const sy = ((i * 173) % (height - 16)) + 8;
            const sr = i % 4 === 0 ? 2 : 1.1;
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    else if (tpl.decor === "comic") {
        // Halftone dots + border tebal ala komik pop art
        ctx.fillStyle = "rgba(239, 68, 68, 0.16)";
        for (let x = 14; x < width; x += 22) {
            for (let y = 14; y < height; y += 22) {
                ctx.beginPath();
                ctx.arc(x, y, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.strokeStyle = "#09090b";
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, width - 16, height - 16);
    }
    else if (tpl.decor === "washitape") {
        // Selotip washi-tape pastel di sudut atas
        const drawTape = (cx, cy, angle, color) => {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(angle);
            ctx.fillStyle = color;
            ctx.fillRect(-44, -10, 88, 20);
            ctx.restore();
        };
        drawTape(42, 22, -0.45, "rgba(147, 197, 253, 0.65)");
        drawTape(width - 42, 24, 0.42, "rgba(253, 186, 116, 0.65)");
        drawTape(width - 48, height - 24, -0.35, "rgba(167, 243, 208, 0.68)");
    }
    else if (tpl.decor === "cyber") {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.10)";
        ctx.lineWidth = 1;
        for (let x = 0; x < width; x += 28) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
        }
        for (let y = 0; y < height; y += 28) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 3;
        ctx.strokeRect(10, 10, width - 20, height - 20);
    }
    else if (tpl.decor === "sakura") {
        ctx.fillStyle = "rgba(236, 72, 153, 0.22)";
        const dots = [
            [26, 26, 8],
            [width - 28, 36, 6],
            [34, height - 48, 7],
            [width - 34, height - 30, 9],
        ];
        for (const [cx, cy, r] of dots) {
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    else if (tpl.decor === "matcha") {
        ctx.strokeStyle = "rgba(21, 128, 61, 0.24)";
        ctx.lineWidth = 2;
        ctx.strokeRect(12, 12, width - 24, height - 24);
    }
    else if (tpl.decor === "y2k") {
        const drawStar = (cx, cy, size) => {
            ctx.fillStyle = "rgba(147, 51, 234, 0.45)";
            ctx.beginPath();
            ctx.moveTo(cx, cy - size);
            ctx.quadraticCurveTo(cx, cy, cx + size, cy);
            ctx.quadraticCurveTo(cx, cy, cx, cy + size);
            ctx.quadraticCurveTo(cx, cy, cx - size, cy);
            ctx.quadraticCurveTo(cx, cy, cx, cy - size);
            ctx.fill();
        };
        drawStar(28, 28, 12);
        drawStar(width - 28, 34, 10);
        drawStar(32, height - 34, 10);
        drawStar(width - 30, height - 28, 13);
    }
    else if (tpl.decor === "newspaper") {
        ctx.strokeStyle = "#292524";
        ctx.lineWidth = 2;
        ctx.strokeRect(14, 14, width - 28, height - 28);
        ctx.fillStyle = "#1c1917";
        ctx.font = "700 18px 'Playfair Display', serif";
        ctx.textAlign = "center";
        ctx.fillText("THE DAILY SNAP • EDITION", width / 2, 40);
        ctx.beginPath();
        ctx.moveTo(26, 48);
        ctx.lineTo(width - 26, 48);
        ctx.stroke();
    }
    ctx.restore();
}
export function drawStickerOverlay(ctx, sticker, width, height) {
    if (sticker === "none")
        return;
    const stickerSets = {
        sparkle: ["✨", "✦", "✧", "✨"],
        hearts: ["💖", "💕", "💗", "💓"],
        stars: ["⭐", "🌟", "✨", "⭐"],
        coquette: ["🎀", "🌸", "🩰", "🎀"],
        street: ["⚡", "🔥", "🤘", "⚡"],
    };
    const icons = stickerSets[sticker];
    const positions = [
        [24, 30, 22, -0.18],
        [width - 24, 34, 22, 0.2],
        [26, height - 30, 22, 0.15],
        [width - 26, height - 30, 22, -0.15],
    ];
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    positions.forEach(([x, y, size, rot], idx) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.font = `${size}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.fillText(icons[idx % icons.length], 0, 0);
        ctx.restore();
    });
    ctx.restore();
}
