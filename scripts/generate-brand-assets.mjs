#!/usr/bin/env node
/**
 * Generates the brand/SEO assets served from public/:
 *   favicon-32x32.png, apple-touch-icon.png, icon-192.png, icon-512.png, og-image.png
 *
 * Icon sources:
 *   - favicon / app icons: src/assets/deva-mascot.png (Deva mascot, transparent PNG)
 *   - og-image: src/assets/devasign.svg (DEVA.PNG wordmark)
 * Run with: pnpm brand-assets
 */
import sharp from 'sharp'
import { mkdirSync, readFileSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const LOGO_PATH = join(ROOT, 'src', 'assets', 'devasign.svg')
const MASCOT_PATH = join(ROOT, 'src', 'assets', 'deva-mascot.png')
const OUT_DIR = join(ROOT, 'public')

const BRAND = {
  bg: '#0a0a0a',
  cyan: '#52D0D0',
  purple: '#7154D6',
}

const logo = readFileSync(LOGO_PATH, 'utf8')

// The wordmark is "DEVA + A + PNG": six paths, all white.
const wordmarkPaths = [...logo.matchAll(/<path d="([^"]+)"/g)].map((match) => match[1])
if (wordmarkPaths.length === 0) {
  throw new Error('Could not read wordmark paths from src/assets/devasign.svg.')
}

function ogSvg() {
  const scale = 560 / 115
  const wordmarkX = (1200 - 560) / 2
  const wordmarkY = 205
  const paths = wordmarkPaths
    .map((d) => `<path d="${d}" fill="#ffffff"/>`)
    .join('\n    ')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glowCyan" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${BRAND.cyan}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="${BRAND.cyan}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowPurple" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${BRAND.purple}" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="${BRAND.purple}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="line" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${BRAND.cyan}"/>
      <stop offset="1" stop-color="${BRAND.purple}"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="${BRAND.bg}"/>
  <circle cx="140" cy="40" r="520" fill="url(#glowCyan)"/>
  <circle cx="1080" cy="610" r="520" fill="url(#glowPurple)"/>
  <g transform="translate(${wordmarkX} ${wordmarkY}) scale(${scale.toFixed(4)})">
    ${paths}
  </g>
  <rect x="540" y="382" width="120" height="4" rx="2" fill="url(#line)"/>
  <text x="600" y="454" text-anchor="middle" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="26" letter-spacing="8" fill="#ffffff" fill-opacity="0.65">ARTIST PORTFOLIO</text>
  <text x="600" y="548" text-anchor="middle" font-family="Segoe UI, Arial, Helvetica, sans-serif" font-size="21" letter-spacing="2" fill="#ffffff" fill-opacity="0.35">devamon.com.ar</text>
</svg>`
}

mkdirSync(OUT_DIR, { recursive: true })

async function renderMascotIcon(size, { padding = 0.06, background = null } = {}) {
  const trimmed = await sharp(MASCOT_PATH).trim({ threshold: 12 }).png().toBuffer({ resolveWithObject: true })
  const inner = Math.max(1, Math.round(size * (1 - padding * 2)))
  const resized = await sharp(trimmed.data)
    .resize(inner, inner, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer({ resolveWithObject: true })
  const left = Math.round((size - resized.info.width) / 2)
  const top = Math.round((size - resized.info.height) / 2)
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: background ?? { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: resized.data, left, top }])
    .png()
    .toBuffer()
}

const darkBg = { r: 10, g: 10, b: 10, alpha: 1 }

writeFileSync(join(OUT_DIR, 'favicon-32x32.png'), await renderMascotIcon(32, { padding: 0.03 }))
writeFileSync(
  join(OUT_DIR, 'apple-touch-icon.png'),
  await renderMascotIcon(180, { padding: 0.1, background: darkBg }),
)
writeFileSync(join(OUT_DIR, 'icon-192.png'), await renderMascotIcon(192, { padding: 0.1, background: darkBg }))
writeFileSync(join(OUT_DIR, 'icon-512.png'), await renderMascotIcon(512, { padding: 0.1, background: darkBg }))
await sharp(Buffer.from(ogSvg())).png().toFile(join(OUT_DIR, 'og-image.png'))

console.log('Wrote public/favicon-32x32.png, apple-touch-icon.png, icon-192.png, icon-512.png, og-image.png')
