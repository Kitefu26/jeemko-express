import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempDisposableSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

function createBuild(t) {
  const directory = mkdtempDisposableSync(join(tmpdir(), 'jeemko-tokens-'));
  t.after(() => directory.remove());
  const root = directory.path;
  const packageDir = join(root, 'packages', 'design-tokens');
  mkdirSync(packageDir, { recursive: true });
  mkdirSync(join(root, 'apps', 'admin'), { recursive: true });
  for (const name of ['package.json', 'tokens.json', 'build-tokens.js']) {
    copyFileSync(new URL(name, import.meta.url), join(packageDir, name));
  }
  const build = (...args) => execFileSync(process.execPath, [join(packageDir, 'build-tokens.js'), ...args], {
    cwd: join(root, 'apps', 'admin'),
  });
  return { root, build };
}

test('generates CSS from the files available in the admin image', (t) => {
  const { root, build } = createBuild(t);
  build('--target', 'admin');

  const css = readFileSync(join(root, 'apps', 'admin', 'tokens.css'), 'utf8');
  assert.match(css, /--elevation-level1-shadow: 0 5px 20px rgba\(59, 29, 18, 0\.09\);/);
  assert.equal(existsSync(join(root, 'apps', 'mobile')), false);
});

test('generates Dart shadows and preserves decimal token values', (t) => {
  const { root, build } = createBuild(t);
  const theme = join(root, 'apps', 'mobile', 'lib', 'app', 'theme');
  mkdirSync(theme, { recursive: true });
  build();

  const dart = readFileSync(join(theme, 'app_tokens.dart'), 'utf8');
  assert.match(dart, /elevationLevel0 = \[\];/);
  assert.match(dart, /elevationLevel1 = \[BoxShadow\(color: Color\.fromRGBO\(59, 29, 18, 0\.09\), offset: Offset\(0, 5\), blurRadius: 20\)\];/);
  for (const level of [2, 3, 4]) {
    assert.ok(dart.includes(`elevationLevel${level} = [BoxShadow(`));
  }
  assert.match(dart, /bottomSheetMaxHeight = 0\.85;/);
});
