/**
 * Jeem'ko Express Design Tokens Build Script
 * Generates platform-specific token files from tokens.json
 *
 * Usage: node build-tokens.js
 * Output:
 *   - apps/admin/tokens.css          (CSS custom properties)
 *   - apps/mobile/lib/app/theme/app_tokens.dart (Dart constants)
 *   - figma-tokens.json              (Figma Token Studio import format)
 */

import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(process.cwd(), '..', '..');
const TOKENS_PATH = path.join(ROOT, 'packages', 'design-tokens', 'tokens.json');

const tokens = JSON.parse(fs.readFileSync(TOKENS_PATH, 'utf-8'));

// ============================================================
// Helpers
// ============================================================

function resolveRefString(str, allTokens) {
  if (typeof str !== 'string') return str;

  // Replace all {category.key} references in the string
  return str.replace(/\{([^}]+)\}/g, (match, ref) => {
    const parts = ref.split('.');
    let value = allTokens;
    for (const part of parts) {
      value = value?.[part];
    }
    if (value?.value !== undefined) {
      // Recursively resolve if the resolved value is also a reference
      return resolveRefString(value.value, allTokens);
    }
    if (value !== undefined && value !== null && typeof value !== 'object') {
      // Primitive value (number, string, boolean)
      return String(value);
    }
    return match; // fallback - keep original if not found
  });
}

function resolveValue(val, allTokens) {
  // If it's a token object with value/type, return the value
  if (val && typeof val === 'object' && val.value !== undefined && val.type !== undefined) {
    return resolveRefString(val.value, allTokens);
  }
  // If it's a plain string, resolve any references inside
  if (typeof val === 'string') {
    return resolveRefString(val, allTokens);
  }
  // If it's a primitive (number, boolean), return as-is
  if (typeof val !== 'object' || val === null) {
    return val;
  }
  return val;
}

function resolveRefs(obj, allTokens) {
  if (typeof obj !== 'object' || obj === null) return obj;

  const result = {};
  for (const [key, val] of Object.entries(obj)) {
    const resolved = resolveValue(val, allTokens);
    if (resolved !== val && resolved !== undefined) {
      result[key] = resolved;
    } else if (typeof val === 'object' && val !== null && val.value === undefined) {
      // Nested object without value/type (e.g., component.button)
      result[key] = resolveRefs(val, allTokens);
    } else {
      result[key] = val;
    }
  }
  return result;
}

function toKebabCase(str) {
  return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}

function formatColor(value) {
  if (typeof value !== 'string') return String(value);
  if (value.startsWith('#')) return value;
  if (value.startsWith('rgba') || value.startsWith('rgb')) return value;
  return value;
}

// ============================================================
// 1. Generate CSS Custom Properties (Admin)
// ============================================================

function generateCSS(tokens) {
  const resolved = resolveRefs(tokens, tokens);
  const lines = ['/* Auto-generated from tokens.json — DO NOT EDIT DIRECTLY */', ''];

  // Light theme (default)
  lines.push(':root {');
  for (const [category, values] of Object.entries(resolved)) {
    if (category === 'colorDark' || category === 'shadowDark' || category.startsWith('$')) continue;
    if (typeof values === 'object' && values !== null) {
      lines.push(`  /* ${category} */`);
      for (const [key, val] of Object.entries(values)) {
        // After resolveRefs, val is either a primitive (string/number) or a nested object
        if (typeof val === 'string' || typeof val === 'number') {
          const cssVar = `--${toKebabCase(category)}-${toKebabCase(key)}`;
          lines.push(`  ${cssVar}: ${formatColor(val)};`);
        } else if (typeof val === 'object' && val !== null) {
          // Nested object (e.g., component.button.height)
          for (const [subKey, subVal] of Object.entries(val)) {
            if (typeof subVal === 'string' || typeof subVal === 'number') {
              const cssVar = `--${toKebabCase(category)}-${toKebabCase(key)}-${toKebabCase(subKey)}`;
              lines.push(`  ${cssVar}: ${formatColor(subVal)};`);
            } else if (typeof subVal === 'object' && subVal !== null) {
              // Triple nested (e.g., elevation.level1.shadow)
              for (const [subSubKey, subSubVal] of Object.entries(subVal)) {
                if (typeof subSubVal === 'string' || typeof subSubVal === 'number') {
                  const cssVar = `--${toKebabCase(category)}-${toKebabCase(key)}-${toKebabCase(subKey)}-${toKebabCase(subSubKey)}`;
                  lines.push(`  ${cssVar}: ${formatColor(subSubVal)};`);
                }
              }
            }
          }
        }
      }
    }
  }
  lines.push('}');
  lines.push('');

  // Dark theme
  lines.push('@media (prefers-color-scheme: dark) {');
  lines.push('  :root {');
  // Resolve dark colors
  const darkColors = resolveRefs(tokens.colorDark, tokens);
  for (const [key, val] of Object.entries(darkColors)) {
    if (typeof val === 'string' || typeof val === 'number') {
      const cssVar = `--${toKebabCase(key)}`;
      lines.push(`    ${cssVar}: ${formatColor(val)};`);
    }
  }
  const darkShadows = resolveRefs(tokens.shadowDark, tokens);
  for (const [key, val] of Object.entries(darkShadows)) {
    if (typeof val === 'string' || typeof val === 'number') {
      const cssVar = `--shadow-${toKebabCase(key)}`;
      lines.push(`    ${cssVar}: ${val};`);
    }
  }
  lines.push('  }');
  lines.push('}');

  return lines.join('\n');
}

// ============================================================
// 2. Generate Dart Constants (Mobile)
// ============================================================

function generateDart(tokens, resolved) {
  const lines = [
    '// Auto-generated from tokens.json — DO NOT EDIT DIRECTLY',
    '// coverage:ignore-file',
    '',
    'import \'package:flutter/material.dart\';',
    '',
    '/// Jeem\'ko Express Design Tokens — Single source of truth',
    'abstract final class AppTokens {',
    '  AppTokens._();',
    '',
  ];

  // Colors
  lines.push('  /// Color tokens');
  const colors = resolved.color || {};
  for (const [key, val] of Object.entries(colors)) {
    if (typeof val === 'string' && val.startsWith('#')) {
      const hex = val.replace('#', '0xFF');
      lines.push(`  static const Color ${key} = Color(${hex});`);
    }
  }

  // Dark colors (as separate getters)
  const darkColors = resolved.colorDark || {};
  if (Object.keys(darkColors).length > 0) {
    lines.push('');
    lines.push('  /// Dark mode color overrides (use with ThemeData.dark())');
    for (const [key, val] of Object.entries(darkColors)) {
      if (typeof val === 'string' && val.startsWith('#')) {
        const hex = val.replace('#', '0xFF');
        lines.push(`  static const Color ${key}Dark = Color(${hex});`);
      }
    }
  }

  // Opacity
  lines.push('');
  lines.push('  /// Opacity tokens');
  const opacity = resolved.opacity || {};
  for (const [key, val] of Object.entries(opacity)) {
    if (typeof val === 'number') {
      lines.push(`  static const double opacity${key.charAt(0).toUpperCase() + key.slice(1)} = ${val};`);
    }
  }

  // Blur
  lines.push('');
  lines.push('  /// Blur tokens (px)');
  const blur = resolved.blur || {};
  for (const [key, val] of Object.entries(blur)) {
    if (typeof val === 'object' && val.value !== undefined) {
      lines.push(`  static const double blur${key.charAt(0).toUpperCase() + key.slice(1)} = ${val.value}.0;`);
    }
  }

  // Motion - Easing
  lines.push('');
  lines.push('  /// Motion easing curves');
  const motionEasing = resolved.motion?.easing || {};
  for (const [key, val] of Object.entries(motionEasing)) {
    if (typeof val === 'object' && val.value !== undefined) {
      // Convert cubic-bezier to Flutter Curve approximation
      lines.push(`  static const Curve motionEasing${key.charAt(0).toUpperCase() + key.slice(1)} = Curves.${key};`);
    }
  }

  // Motion - Duration
  lines.push('');
  lines.push('  /// Motion durations');
  const motionDuration = resolved.motion?.duration || {};
  for (const [key, val] of Object.entries(motionDuration)) {
    if (typeof val === 'object' && val.value !== undefined) {
      const ms = parseInt(val.value.replace('ms', ''));
      lines.push(`  static const Duration motionDuration${key.charAt(0).toUpperCase() + key.slice(1)} = Duration(milliseconds: ${ms});`);
    }
  }

  // Motion - Stagger
  lines.push('');
  lines.push('  /// Motion stagger delays');
  const motionStagger = resolved.motion?.stagger || {};
  for (const [key, val] of Object.entries(motionStagger)) {
    if (typeof val === 'object' && val.value !== undefined) {
      const ms = parseInt(val.value.replace('ms', ''));
      lines.push(`  static const Duration motionStagger${key.charAt(0).toUpperCase() + key.slice(1)} = Duration(milliseconds: ${ms});`);
    }
  }

  // Elevation
  lines.push('');
  lines.push('  /// Elevation levels (shadow + surface tint)');
  const elevation = resolved.elevation || {};
  for (const [level, val] of Object.entries(elevation)) {
    if (typeof val === 'object' && val.shadow !== undefined) {
      // shadow is a reference string, we'll use a BoxShadow approximation
      lines.push(`  /// ${level}: ${val.description}`);
      lines.push(`  static const List<BoxShadow> elevation${level.charAt(0).toUpperCase() + level.slice(1)} = [${val.shadow ? `BoxShadow(color: ${val.shadow.replace('{color.shadow', 'AppTokens.shadow')}, blurRadius: 20, offset: Offset(0, 5))` : 'BoxShadow.none'}]`);
    }
  }

  // Spacing
  lines.push('');
  lines.push('  /// Spacing tokens (px)');
  const spacing = resolved.spacing || {};
  for (const [key, val] of Object.entries(spacing)) {
    if (typeof val === 'object' && val.value !== undefined) {
      lines.push(`  static const double spacing${key.charAt(0).toUpperCase() + key.slice(1)} = ${val.value}.0;`);
    } else if (typeof val === 'number') {
      lines.push(`  static const double spacing${key.charAt(0).toUpperCase() + key.slice(1)} = ${val}.0;`);
    }
  }

  // Radius
  lines.push('');
  lines.push('  /// Border radius tokens (px)');
  const radius = resolved.radius || {};
  for (const [key, val] of Object.entries(radius)) {
    if (typeof val === 'object' && val.value !== undefined) {
      lines.push(`  static const double radius${key.charAt(0).toUpperCase() + key.slice(1)} = ${val.value}.0;`);
    } else if (typeof val === 'number') {
      lines.push(`  static const double radius${key.charAt(0).toUpperCase() + key.slice(1)} = ${val}.0;`);
    }
  }

  // Shadows - simplified as strings for now (Dart BoxShadow needs parsing)
  lines.push('');
  lines.push('  /// Shadow tokens (as CSS strings for reference)');
  const shadows = resolved.shadow || {};
  for (const [key, val] of Object.entries(shadows)) {
    if (typeof val === 'object' && val.value !== undefined) {
      lines.push(`  static const String shadow${key.charAt(0).toUpperCase() + key.slice(1)} = '${val.value.replace(/'/g, "\\'")}';`);
    } else if (typeof val === 'string') {
      lines.push(`  static const String shadow${key.charAt(0).toUpperCase() + key.slice(1)} = '${val.replace(/'/g, "\\'")}';`);
    }
  }

  // Typography
  lines.push('');
  lines.push('  /// Typography tokens');
  const typo = resolved.typography || {};
  if (typo.fontFamily) {
    lines.push('  /// Font families');
    for (const [key, val] of Object.entries(typo.fontFamily)) {
      if (typeof val === 'object' && val.value !== undefined) {
        lines.push(`  static const String fontFamily${key.charAt(0).toUpperCase() + key.slice(1)} = '${val.value}';`);
      } else if (typeof val === 'string') {
        lines.push(`  static const String fontFamily${key.charAt(0).toUpperCase() + key.slice(1)} = '${val}';`);
      }
    }
  }
  if (typo.fontSize) {
    lines.push('  /// Font sizes');
    for (const [key, val] of Object.entries(typo.fontSize)) {
      if (typeof val === 'object' && val.value !== undefined) {
        lines.push(`  static const double fontSize${key.charAt(0).toUpperCase() + key.slice(1)} = ${val.value}.0;`);
      } else if (typeof val === 'number') {
        lines.push(`  static const double fontSize${key.charAt(0).toUpperCase() + key.slice(1)} = ${val}.0;`);
      }
    }
  }
  if (typo.fontWeight) {
    lines.push('  /// Font weights');
    for (const [key, val] of Object.entries(typo.fontWeight)) {
      if (typeof val === 'object' && val.value !== undefined) {
        lines.push(`  static const FontWeight fontWeight${key.charAt(0).toUpperCase() + key.slice(1)} = FontWeight.w${val.value};`);
      } else if (typeof val === 'number') {
        lines.push(`  static const FontWeight fontWeight${key.charAt(0).toUpperCase() + key.slice(1)} = FontWeight.w${val};`);
      }
    }
  }
  if (typo.lineHeight) {
    lines.push('  /// Line heights');
    for (const [key, val] of Object.entries(typo.lineHeight)) {
      if (typeof val === 'object' && val.value !== undefined) {
        lines.push(`  static const double lineHeight${key.charAt(0).toUpperCase() + key.slice(1)} = ${val.value};`);
      } else if (typeof val === 'number') {
        lines.push(`  static const double lineHeight${key.charAt(0).toUpperCase() + key.slice(1)} = ${val};`);
      }
    }
  }
  if (typo.letterSpacing) {
    lines.push('  /// Letter spacing');
    for (const [key, val] of Object.entries(typo.letterSpacing)) {
      if (typeof val === 'object' && val.value !== undefined) {
        lines.push(`  static const double letterSpacing${key.charAt(0).toUpperCase() + key.slice(1)} = ${parseFloat(val.value.replace('em', ''))};`);
      }
    }
  }

  // Breakpoints
  lines.push('');
  lines.push('  /// Breakpoints (px)');
  const bp = resolved.breakpoints || {};
  for (const [key, val] of Object.entries(bp)) {
    if (typeof val === 'object' && val.value !== undefined) {
      lines.push(`  static const double breakpoint${key.toUpperCase()} = ${val.value}.0;`);
    } else if (typeof val === 'number') {
      lines.push(`  static const double breakpoint${key.toUpperCase()} = ${val}.0;`);
    }
  }

  // Z-Index
  lines.push('');
  lines.push('  /// Z-index tokens');
  const zIndex = resolved.zIndex || {};
  for (const [key, val] of Object.entries(zIndex)) {
    if (typeof val === 'object' && val.value !== undefined) {
      lines.push(`  static const int zIndex${key.charAt(0).toUpperCase() + key.slice(1)} = ${val.value};`);
    } else if (typeof val === 'number') {
      lines.push(`  static const int zIndex${key.charAt(0).toUpperCase() + key.slice(1)} = ${val};`);
    }
  }

  // Transition (legacy)
  lines.push('');
  lines.push('  /// Transition durations (legacy)');
  const transition = resolved.transition || {};
  for (const [key, val] of Object.entries(transition)) {
    if (typeof val === 'object' && val.value !== undefined) {
      const ms = parseInt(val.value.replace('ms', ''));
      lines.push(`  static const Duration transition${key.charAt(0).toUpperCase() + key.slice(1)} = Duration(milliseconds: ${ms});`);
    } else if (typeof val === 'string') {
      const ms = parseInt(val.replace('ms', ''));
      lines.push(`  static const Duration transition${key.charAt(0).toUpperCase() + key.slice(1)} = Duration(milliseconds: ${ms});`);
    }
  }

  // Component tokens
  lines.push('');
  lines.push('  /// Component-level tokens');
  const comp = resolved.component || {};
  for (const [compName, compVals] of Object.entries(comp)) {
    if (typeof compVals === 'object' && compVals !== null) {
      lines.push(`  /// ${compName}`);
      for (const [key, val] of Object.entries(compVals)) {
        if (typeof val === 'object' && val.value !== undefined) {
          const constName = `${compName}${key.charAt(0).toUpperCase() + key.slice(1)}`;
          if (val.unit === 'px') {
            lines.push(`  static const double ${constName} = ${val.value}.0;`);
          } else if (val.type === 'color' || (typeof val.value === 'string' && val.value.startsWith('#'))) {
            const hex = String(val.value).replace('#', '0xFF');
            lines.push(`  static const Color ${constName} = Color(${hex});`);
          } else if (typeof val.value === 'string') {
            lines.push(`  static const String ${constName} = '${val.value}';`);
          } else if (typeof val.value === 'number') {
            lines.push(`  static const double ${constName} = ${val.value}.0;`);
          } else if (typeof val.value === 'boolean') {
            lines.push(`  static const bool ${constName} = ${val.value};`);
          } else if (typeof val.value === 'object') {
            // Nested arrays or objects - skip for now
          }
        } else if (typeof val === 'number') {
          const constName = `${compName}${key.charAt(0).toUpperCase() + key.slice(1)}`;
          lines.push(`  static const double ${constName} = ${val}.0;`);
        } else if (typeof val === 'string' && val.startsWith('#')) {
          const constName = `${compName}${key.charAt(0).toUpperCase() + key.slice(1)}`;
          const hex = val.replace('#', '0xFF');
          lines.push(`  static const Color ${constName} = Color(${hex});`);
        } else if (typeof val === 'string') {
          const constName = `${compName}${key.charAt(0).toUpperCase() + key.slice(1)}`;
          lines.push(`  static const String ${constName} = '${val}';`);
        } else if (typeof val === 'object' && val !== null) {
          // Nested (e.g., button.height.sm)
          for (const [subKey, subVal] of Object.entries(val)) {
            if (typeof subVal === 'object' && subVal.value !== undefined) {
              const constName = `${compName}${key.charAt(0).toUpperCase() + key.slice(1)}${subKey.charAt(0).toUpperCase() + subKey.slice(1)}`;
              if (subVal.unit === 'px') {
                lines.push(`  static const double ${constName} = ${subVal.value}.0;`);
              } else if (typeof subVal.value === 'number') {
                lines.push(`  static const double ${constName} = ${subVal.value}.0;`);
              }
            } else if (typeof subVal === 'number') {
              const constName = `${compName}${key.charAt(0).toUpperCase() + key.slice(1)}${subKey.charAt(0).toUpperCase() + subKey.slice(1)}`;
              lines.push(`  static const double ${constName} = ${subVal}.0;`);
            }
          }
        }
      }
    }
  }

  lines.push('}');
  return lines.join('\n');
}

// ============================================================
// 3. Generate Figma Token Studio Format
// ============================================================

function generateFigmaTokens(tokens) {
  // Token Studio expects a specific format:
  // { "color": { "primary": { "value": "#713817", "type": "color" } } }
  // We'll output a cleaned version of the original tokens.json
  const figmaTokens = {};

  for (const [category, values] of Object.entries(tokens)) {
    if (category.startsWith('$') || category === 'colorDark' || category === 'shadowDark') continue;
    figmaTokens[category] = {};
    for (const [key, val] of Object.entries(values)) {
      if (val?.value !== undefined && val?.type) {
        figmaTokens[category][key] = { value: val.value, type: val.type };
        if (val.description) figmaTokens[category][key].description = val.description;
      } else if (typeof val === 'object' && val !== null && !val.type) {
        // Nested object
        figmaTokens[category][key] = {};
        for (const [subKey, subVal] of Object.entries(val)) {
          if (subVal?.value !== undefined && subVal?.type) {
            figmaTokens[category][key][subKey] = { value: subVal.value, type: subVal.type };
            if (subVal.description) figmaTokens[category][key][subKey].description = subVal.description;
          }
        }
      }
    }
  }

  // Add dark mode as a separate theme
  figmaTokens.$themes = [
    { name: 'light', selectedTokenSets: ['color', 'shadow'] },
    { name: 'dark', selectedTokenSets: ['colorDark', 'shadowDark'] }
  ];

  return JSON.stringify(figmaTokens, null, 2);
}

// ============================================================
// Main
// ============================================================

const resolvedTokens = resolveRefs(tokens, tokens);
const adminCSS = generateCSS(tokens);
const mobileDart = generateDart(tokens, resolvedTokens);
const figmaJSON = generateFigmaTokens(tokens);

// Write files
const adminOut = path.join(ROOT, 'apps', 'admin', 'tokens.css');
const mobileOut = path.join(ROOT, 'apps', 'mobile', 'lib', 'app', 'theme', 'app_tokens.dart');
const figmaOut = path.join(ROOT, 'packages', 'design-tokens', 'figma-tokens.json');

fs.writeFileSync(adminOut, adminCSS);
fs.writeFileSync(mobileOut, mobileDart);
fs.writeFileSync(figmaOut, figmaJSON);

console.log('✅ Generated:');
console.log(`   ${adminOut}`);
console.log(`   ${mobileOut}`);
console.log(`   ${figmaOut}`);
console.log('');
console.log('Next steps:');
console.log('  1. Import apps/admin/tokens.css in apps/admin/app/globals.css (@import "./tokens.css";)');
console.log('  2. Replace mobile token imports with: import \'app_tokens.dart\';');
console.log('  3. Import figma-tokens.json in Figma via Token Studio plugin');