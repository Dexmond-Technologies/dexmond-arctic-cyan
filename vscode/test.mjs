#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
const themePath = path.join(__dirname, 'themes', 'dexmond-arctic-cyan-color-theme.json');
const theme = JSON.parse(fs.readFileSync(themePath, 'utf8'));

// 1. Manifest & Zero-Dependency Invariants
assert.equal(pkg.publisher, 'dexmond-technologies');
assert.equal(pkg.name, 'dexmond-arctic-cyan');
assert.equal(Object.keys(pkg.dependencies || {}).length, 0, 'Theme must have zero runtime dependencies');
assert.ok(fs.existsSync(path.join(__dirname, pkg.icon)), 'Marketplace icon must exist');
assert.ok(fs.existsSync(path.join(__dirname, 'README.md')), 'README.md must exist');
assert.ok(fs.existsSync(path.join(__dirname, 'CHANGELOG.md')), 'CHANGELOG.md must exist');
assert.ok(fs.existsSync(path.join(__dirname, 'LICENSE')), 'LICENSE must exist');

// 2. Theme Schema & Color Syntax Verification
assert.equal(theme.name, 'Dexmond Arctic Cyan');
assert.equal(theme.type, 'dark');
assert.equal(theme.semanticHighlighting, true);
assert.ok(theme.colors && typeof theme.colors === 'object');
assert.ok(Array.isArray(theme.tokenColors) && theme.tokenColors.length > 0);

const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
for (const [k, v] of Object.entries(theme.colors)) {
  assert.match(v, HEX_RE, `Invalid color hex for colors.${k}: ${v}`);
}
for (const [idx, rule] of theme.tokenColors.entries()) {
  if (rule.settings?.foreground) {
    assert.match(rule.settings.foreground, HEX_RE, `Invalid tokenColors[${idx}].foreground: ${rule.settings.foreground}`);
  }
  if (rule.settings?.background) {
    assert.match(rule.settings.background, HEX_RE, `Invalid tokenColors[${idx}].background: ${rule.settings.background}`);
  }
}

// 3. WCAG 2.1 Contrast Ratio Verification
function hexToRgb(hex) {
  const clean = hex.slice(1);
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.slice(0, 6);
  return [
    parseInt(full.slice(0, 2), 16) / 255,
    parseInt(full.slice(2, 4), 16) / 255,
    parseInt(full.slice(4, 6), 16) / 255,
  ];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg, bg) {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const pairs = [
  ['editor.foreground', 'editor.background', 7.0],
  ['sideBar.foreground', 'sideBar.background', 7.0],
  ['terminal.foreground', 'terminal.background', 7.0],
  ['tab.activeForeground', 'tab.activeBackground', 7.0],
  ['button.foreground', 'button.background', 7.0],
  ['statusBar.foreground', 'statusBar.background', 4.5],
];

for (const [fgKey, bgKey, minRatio] of pairs) {
  const ratio = contrastRatio(theme.colors[fgKey], theme.colors[bgKey]);
  assert.ok(ratio >= minRatio, `WCAG contrast regression on ${fgKey} vs ${bgKey}: ${ratio.toFixed(2)} < ${minRatio}`);
}

console.log(`ARCTIC CYAN VSCODE THEME TESTS PASS: ${Object.keys(theme.colors).length} UI colors, ${theme.tokenColors.length} token rules, WCAG 2.1 contrast verified.`);
