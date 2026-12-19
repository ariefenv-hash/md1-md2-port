/**
 * 生成两份归档：
 *   1) public/aosp-material-port.zip（以及根目录 ./aosp-material-port.zip）—— 完整源码归档
 *   2) public/aosp-audit-sources.zip（以及根目录 ./aosp-audit-sources.zip）—— 所有考证 AOSP / AndroidX 参考源码与审计文档归档
 *
 * 优先调用系统 zip；若环境缺少 zip（如精简容器），自动回退到 Python 标准库 zipfile。
 *   npm run archive
 *   npm run archive:audit
 */
import { copyFileSync, mkdirSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_PORT = join(ROOT, 'public/aosp-material-port.zip');
const OUT_PORT_ROOT = join(ROOT, 'aosp-material-port.zip');
const OUT_AUDIT = join(ROOT, 'public/aosp-audit-sources.zip');
const OUT_AUDIT_ROOT = join(ROOT, 'aosp-audit-sources.zip');

const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage', '.git', 'derived']);
const SKIP_FILES = new Set([
  'public/aosp-material-port.zip',
  'aosp-material-port.zip',
  'public/aosp-audit-sources.zip',
  'aosp-audit-sources.zip',
  'bun.lock',
]);

function walk(dir, acc = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    const rel = relative(ROOT, full).split('\\').join('/');
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      walk(full, acc);
    } else if (e.isFile()) {
      if (SKIP_FILES.has(rel) || rel.endsWith('.log') || rel.startsWith('.env')) continue;
      acc.push(rel);
    }
  }
  return acc;
}

function writeZip(outPath, files) {
  mkdirSync(dirname(outPath), { recursive: true });
  let usedZipCli = false;
  try {
    execFileSync('zip', ['-v'], { stdio: 'ignore' });
    execFileSync('zip', ['-q', '-6', '-@', outPath], {
      cwd: ROOT,
      input: files.join('\n') + '\n',
      stdio: ['pipe', 'inherit', 'inherit'],
    });
    usedZipCli = true;
  } catch {
    const pyScript = `
import sys, zipfile
out = sys.argv[1]
files = [line.strip() for line in sys.stdin if line.strip()]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
    for rel in files:
        zf.write(rel, rel)
`;
    execFileSync('python3', ['-c', pyScript, outPath], {
      cwd: ROOT,
      input: files.join('\n') + '\n',
      stdio: ['pipe', 'inherit', 'inherit'],
    });
  }
  const data = readFileSync(outPath);
  const sha = createHash('sha256').update(data).digest('hex').slice(0, 16);
  console.log(
    `  ✅ ${relative(ROOT, outPath)} · ${files.length} 文件 · ${data.length} B · sha256=${sha} (${usedZipCli ? 'zip' : 'python-zipfile'})`
  );
}

const auditOnly = process.argv.includes('--audit-only');

// 1) 考证资料归档（docs/reference 全部真源 XML/Java + docs/ 下的审计与验证记录）
const auditFiles = [];
const refDir = join(ROOT, 'docs/reference');
if (existsSync(refDir)) {
  walk(refDir, auditFiles);
}
const docsDir = join(ROOT, 'docs');
if (existsSync(docsDir)) {
  for (const e of readdirSync(docsDir, { withFileTypes: true })) {
    if (e.isFile() && /\.(md|json)$/i.test(e.name)) {
      auditFiles.push(`docs/${e.name}`);
    }
  }
}
auditFiles.sort();
writeZip(OUT_AUDIT, auditFiles);
copyFileSync(OUT_AUDIT, OUT_AUDIT_ROOT);

// 2) 完整项目源码归档
if (!auditOnly) {
  const allFiles = walk(ROOT).sort();
  writeZip(OUT_PORT, allFiles);
  copyFileSync(OUT_PORT, OUT_PORT_ROOT);
}
