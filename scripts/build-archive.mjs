/**
 * 生成当轮源码归档 public/aosp-material-port.zip（页脚可下载）。
 * 排除构建产物 / 依赖 / git / 日志 / 归档自身；仅用 Node 内置 + 系统 zip。
 *   npm run archive
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public/aosp-material-port.zip');
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage', '.git', 'derived']);
const SKIP_FILES = new Set(['public/aosp-material-port.zip']);

function walk(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    const rel = relative(ROOT, full).split('\\').join('/');
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      walk(full, acc);
    } else if (e.isFile()) {
      if (SKIP_FILES.has(rel) || rel.endsWith('.log')) continue;
      acc.push(rel);
    }
  }
  return acc;
}

const files = walk(ROOT).sort();
execFileSync('zip', ['-q', '-6', '-@', OUT], {
  cwd: ROOT,
  input: files.join('\n') + '\n',
  stdio: ['pipe', 'inherit', 'inherit'],
});
const data = readFileSync(OUT);
console.log(`  ✅ aosp-material-port.zip · ${files.length} 文件 · ${data.length} B · sha256=${createHash('sha256').update(data).digest('hex').slice(0, 16)}`);
