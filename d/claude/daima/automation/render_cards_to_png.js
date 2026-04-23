/**
 * Card to PNG Renderer
 * Uses sharp for image generation
 * Creates Xiaohongshu-style info cards with Chinese text
 */

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const FONT_DIR = path.join(__dirname, '..', 'node_modules', '@jimp', 'fonts', 'fonts');

function createSVGFromContent(textContent, options = {}) {
    const {
        width = 1080,
        height = 1440,
        padding = 60,
        titleSize = 56,
        bodySize = 36,
        lineHeight = 56
    } = options;

    // Parse content to lines
    const parsedLines = parseContent(textContent);

    // Build SVG
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
        <defs>
            <linearGradient id="bg" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style="stop-color:#FFFFFF"/>
                <stop offset="100%" style="stop-color:#FAFAFC"/>
            </linearGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="url(#bg)"/>
        <style>
            .title { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; font-size: ${titleSize}px; font-weight: bold; fill: #1A1A1A; }
            .section { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; font-size: ${bodySize + 4}px; font-weight: bold; fill: #FF6B6B; }
            .body { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; font-size: ${bodySize}px; fill: #3A3A3A; }
            .bullet { font-family: "Microsoft YaHei", "PingFang SC", sans-serif; font-size: ${bodySize}px; fill: #FF6B6B; }
        </style>
    `;

    let currentY = padding + 60;

    for (const line of parsedLines) {
        if (line.isTitle) {
            // Title
            const safeText = escapeXml(line.text);
            svg += `<text x="${padding}" y="${currentY}" class="title">${safeText}</text>`;
            currentY += 30;
            // Accent line
            svg += `<rect x="${padding}" y="${currentY}" width="80" height="6" fill="#FF6B6B"/>`;
            currentY += 50;
        } else if (line.isSection) {
            // Section header
            const safeText = escapeXml(line.text);
            svg += `<text x="${padding}" y="${currentY}" class="section">${safeText}</text>`;
            currentY += lineHeight;
        } else if (line.isBullet) {
            // Bullet point
            const safeText = escapeXml(line.text);
            svg += `<text x="${padding}" y="${currentY}" class="bullet">•</text>`;
            svg += `<text x="${padding + 40}" y="${currentY}" class="body">${safeText}</text>`;
            currentY += lineHeight;
        } else if (line.isSeparator) {
            // Separator
            svg += `<line x1="${padding}" y1="${currentY}" x2="${width - padding}" y2="${currentY}" stroke="#E8E8E8" stroke-width="2"/>`;
            currentY += 40;
        } else {
            // Regular text
            const safeText = escapeXml(line.text);
            svg += `<text x="${padding}" y="${currentY}" class="body">${safeText}</text>`;
            currentY += lineHeight;
        }
    }

    svg += '</svg>';
    return svg;
}

function escapeXml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function parseContent(textContent) {
    const lines = [];
    const rawLines = textContent.split('\n');

    for (const rawLine of rawLines) {
        const trimmed = rawLine.trim();
        if (!trimmed) continue;

        if (trimmed.startsWith('# ')) {
            lines.push({ isTitle: true, text: trimmed.substring(2) });
        } else if (trimmed.startsWith('## ')) {
            lines.push({ isSection: true, text: trimmed.substring(3) });
        } else if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
            lines.push({ isBullet: true, text: trimmed.replace(/^[\s\-•]+/, '') });
        } else if (trimmed === '---') {
            lines.push({ isSeparator: true });
        } else {
            lines.push({ isBody: true, text: trimmed });
        }
    }
    return lines;
}

async function createInfoCard(textContent, outputPath, options = {}) {
    const svgContent = createSVGFromContent(textContent, options);

    // Convert SVG to PNG using sharp
    await sharp(Buffer.from(svgContent))
        .png()
        .toFile(outputPath);

    console.log(`Card saved to: ${outputPath}`);
    return outputPath;
}

// Main execution
if (require.main === module) {
    const args = process.argv.slice(2);

    if (args.length < 2) {
        console.log('Usage: node render_cards_to_png.js <content_file> <output_file>');
        console.log('Options: --width 1080 --height 1440');
        process.exit(1);
    }

    const contentFile = args[0];
    const outputFile = args[1];

    if (!fs.existsSync(contentFile)) {
        console.error(`Content file not found: ${contentFile}`);
        process.exit(1);
    }

    const content = fs.readFileSync(contentFile, 'utf8');
    createInfoCard(content, outputFile)
        .then(() => console.log('Done'))
        .catch(err => {
            console.error(err);
            process.exit(1);
        });
}

module.exports = { createInfoCard, createSVGFromContent };