#!/usr/bin/env node
/**
 * Generate PNG icons from SVG sources
 * Requires: sharp (npm install sharp)
 * Usage: node scripts/generate-pngs.js
 */

import sharp from 'sharp';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const sizes = [16, 32, 48, 64, 128, 256, 512];
const inputSvg = readFileSync(resolve('.', 'icon.svg'));

async function generatePngs() {
  console.log('Generating PNG icons from icon.svg...');
  
  for (const size of sizes) {
    const outputPath = resolve('.', `icon-${size}.png`);
    try {
      await sharp(inputSvg)
        .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(outputPath);
      console.log(`✓ Generated ${outputPath} (${size}x${size})`);
    } catch (error) {
      console.error(`✗ Failed to generate ${size}x${size}:`, error.message);
    }
  }
  
  // Also generate favicon.ico (16x16, 32x32, 48x48)
  try {
    await sharp(inputSvg)
      .resize(48, 48, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(resolve('.', 'favicon.png'));
    console.log('✓ Generated favicon.png');
  } catch (error) {
    console.error('✗ Failed to generate favicon.png:', error.message);
  }
  
  console.log('\nDone! Install sharp to run: npm install sharp');
}

generatePngs().catch(console.error);