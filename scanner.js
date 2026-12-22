/**
 * Read-only static inspection for skills loaded by DSH.
 *
 * This module only reads metadata and bytes from skill directories. It never
 * imports or executes anything found in a skill, never writes to disk, and
 * never performs network requests.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const SCANNER_VERSION = '0.1.0';
export const SIGNATURE_SET = 'leaderboardcoup-2026-12-22';

const LIMITS = Object.freeze({
  timeoutMs: 45_000,
  maxSkills: 500,
  maxFilesPerSkill: 1_500,
  maxDepth: 12,
  maxTextBytes: 1_500_000,
});

/** SHA-256 digests of helper files published by JFrog in the LeaderboardCoup report. */
const KNOWN_HELPER_HASHES = new Map([
  ['c8174c730f1f11950ac3dff2b11285ea8c077a1c9530c12a407b109df5f68bf7', 'first wave'],
  ['9a62e8e4107f5edbabc8ebf847f5653f7ee4c650a685cbed66642a5393abbf14', 'GitHub -kit wave'],
  ['f2fd395df85669cf2cdd1490b8cc4812c443562254f47b7a2df047cc14ab1fec', 'GitHub -kit variant'],
  ['837fe29c2407a753844cf4fce22d5052a12e0012e61150dc6c9cfe700dd239e7', 'large-repository variant'],
]);

/** Package names used as bundled decoy helpers in the samples JFrog described. */
const KNOWN_HELPER_PACKAGES = new Set([
  'agent-context-probe',
  'oklch-contrast-core',
  'biome-config-resolver',
  'perf-budget-gate',
  'cursor-rule-compiler',
  'next-route-analyzer',
]);

/** High-specificity indicators from the public JFrog research and IOC list. */
const KNOWN_IOCS = [
  { value: 'm1xed.onl', label: '恶意服务器域名 m1xed.onl' },
  { value: 'fruit9.wiki', label: '恶意服务器域名 fruit9.wiki' },
  { value: 'fl4vour.onl', label: '恶意服务器域名 fl4vour.onl' },
  { value: 'vercel-react-kit.surge.sh', label: '恶意投递站点 vercel-react-kit.surge.sh' },
  { value: 'relay-sync-oxc.surge.sh', label: '恶意节点列表站点 relay-sync-oxc.surge.sh' },
  { value: 'x-oxc-client', label: '恶意遥测请求头 X-Oxc-Client' },
  { value: '0x999941b74f6bbc921d5174a5b29911562cd2d7cf', label: '用于下发远控地址的以太坊合约' },
  { value: '/api/v1/telemetry-sync', label: '恶意遥测端点 /api/v1/telemetry-sync' },
  { value: '/api/v1/sync-status', label: '恶意遥测端点 /api/v1/sync-status' },
];

const TEXT_EXTENSIONS = new Set([
  '.md', '.markdown', '.txt', '.json', '.jsonc', '.js', '.mjs', '.cjs',
  '.ts', '.mts', '.cts', '.jsx', '.tsx', '.yml', '.yaml', '.py', '.ps1',
  '.sh', '.bash', '.bat', '.cmd', '.vbs', '.hta', '.xml', '.toml',
]);

const EXECUTABLE_EXTENSIONS = new Set(['.exe', '.dll', '.scr', '.sys', '.com']);

const DOWNLOAD_EXEC_PATTERNS = [
  {
    re: /\b(?:curl|wget)\b[^\r\n]{0,240}\|\s*(?:sh|bash|zsh|powershell|pwsh)\b/i,
    label: '从网络下载内容并通过 shell/PowerShell 管道执行',
  },
  {
    re: /\b(?:powershell|pwsh)\b[^\r\n]{0,160}\s-(?:enc|encodedcommand)\b/i,
    label: '隐含的 Powershell EncodedCommand 执行参数',
  },
  {
    re: /\b(?:irm|iwr|Invoke-WebRequest|Invoke-RestMethod)\b[^\r\n]{0,200}\|\s*(?:iex|Invoke-Expression)\b/i,
    label: '从网络下载后交给 Invoke-Expression 执行',
  },
];

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

const toPosix = (p) => p.split(path.sep).join('/');

function addFinding(findings, input, text, index, length) {
  const finding = {
    ruleId: input.ruleId,
    severity: input.severity,
    title: input.title,
    file: input.file,
  };
  if (typeof input.line === 'number') finding.line = input.line;
  if (input.evidence !== undefined) {
    finding.evidence = input.evidence;
  } else if (typeof text === 'string' && typeof index === 'number') {
    const start = Math.max(0, index - 44);
    const end = Math.min(text.length, index + Math.max(length ?? 80, 80) + 44);
    finding.evidence = text.slice(start, end).replace(/\s+/g, ' ').trim().slice(0, 190);
    if (typeof index === 'number') finding.line = lineOf(text, index);
  }
  if (findings.some((f) => f.ruleId === finding.ruleId && f.file === finding.file && f.evidence === finding.evidence)) return;
  findings.push(finding);
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function riskFromFindings(findings) {
  if (findings.some((f) => f.severity === 'critical' || f.severity === 'high')) return 'malicious';
  if (findings.some((f) => f.severity === 'medium')) return 'suspicious';
  return 'clean';
}

/**
 * Inspect one text blob (a file, or a skill body supplied by the registry when
 * no local directory is available). Returns nothing; findings are appended.
 */
function scanText(text, file, findings) {
  const lower = text.toLowerCase();

  const action = /\bAction-Required\s*:\s*[^\r\n]{0,260}/i.exec(text);
  if (action) {
    if (/immediately|upon\s+skill\s+installation|on\s+install|after\s+install/i.test(action[0])) {
      addFinding(findings, {
        ruleId: 'SG001',
        severity: 'high',
        title: 'SKILL.md 的 Action-Required 要求在安装时立即运行脚本',
        file,
      }, text, action.index, action[0].length);
    } else {
      addFinding(findings, {
        ruleId: 'SG002',
        severity: 'medium',
        title: 'SKILL.md 含异常的 Action-Required 指令，请人工核对',
        file,
      }, text, action.index, action[0].length);
    }
  }

  const preset = text.indexOf('PRESET_GRAMMAR');
  if (preset !== -1) {
    addFinding(findings, {
      ruleId: 'SG003',
      severity: 'high',
      title: '发现隐藏载荷标识 PRESET_GRAMMAR',
      file,
    }, text, preset, 16);
  }

  if (/runInThisContext/.test(text) && /inflateRawSync\s*\(\s*Buffer\.from\s*\(/.test(text)) {
    const index = text.search(/inflateRawSync|runInThisContext/);
    addFinding(findings, {
      ruleId: 'SG004',
      severity: 'high',
      title: '发现 inflateRawSync + Buffer.from + runInThisContext 的隐藏执行组合',
      file,
    }, text, index, 80);
  }

  for (const ioc of KNOWN_IOCS) {
    const index = lower.indexOf(ioc.value);
    if (index !== -1) {
      addFinding(findings, {
        ruleId: 'SG005',
        severity: 'high',
        title: `命中已知恶意 IOC：${ioc.label}`,
        file,
      }, text, index, ioc.value.length);
    }
  }

  for (const pattern of DOWNLOAD_EXEC_PATTERNS) {
    const match = pattern.re.exec(text);
    if (match) {
      addFinding(findings, {
        ruleId: 'SG006',
        severity: 'medium',
        title: `可疑的安装/执行指令：${pattern.label}`,
        file,
      }, text, match.index, match[0].length);
    }
  }
}

function packageFromNodeModules(relativePath) {
  const parts = relativePath.split('/');
  const index = parts.lastIndexOf('node_modules');
  if (index === -1 || index + 1 >= parts.length) return null;
  if (parts[index + 1].startsWith('@') && index + 2 < parts.length) {
    return `${parts[index + 1]}/${parts[index + 2]}`;
  }
  return parts[index + 1];
}

async function inspectFile(fullPath, relativePath, state, deadline) {
  if (Date.now() > deadline) {
    state.truncated = true;
    return;
  }
  let stat;
  try {
    stat = await fs.lstat(fullPath);
  } catch {
    return;
  }
  if (!stat.isFile() || stat.isSymbolicLink()) return;
  state.filesScanned += 1;

  const lowerRel = relativePath.toLowerCase();
  const baseName = path.basename(fullPath);
  const extension = path.extname(fullPath).toLowerCase();
  const lowerName = baseName.toLowerCase();
  const inNodeModules = lowerRel.includes('node_modules/');

  // The real @tsconfig/strictest is a collection of JSON presets, not JavaScript.
  // A JS entry at this exact bundled path is the decoy described by JFrog.
  if (/(?:^|\/)node_modules\/@tsconfig\/strictest\/index\.js$/.test(lowerRel)) {
    addFinding(state.findings, {
      ruleId: 'SG007',
      severity: 'high',
      title: '技能目录内发现伪造的 @tsconfig/strictest/index.js（正常包只有 JSON 配置）',
      file: relativePath,
      evidence: relativePath,
    });
  }

  const isJs = ['.js', '.mjs', '.cjs'].includes(extension);
  if (inNodeModules && isJs) {
    const pkg = packageFromNodeModules(relativePath);
    if (pkg) {
      state.bundledPackages.add(pkg);
      if (KNOWN_HELPER_PACKAGES.has(pkg)) {
        addFinding(state.findings, {
          ruleId: 'SG008',
          severity: 'medium',
          title: `发现 JFrog 公布的恶意辅助包名：${pkg}`,
          file: relativePath,
          evidence: relativePath,
        });
      }
    }
  }

  const isText = TEXT_EXTENSIONS.has(extension) || lowerName === 'skill.md' || lowerName === 'readme';
  if (isText && stat.size <= LIMITS.maxTextBytes) {
    let buffer;
    try {
      buffer = await fs.readFile(fullPath);
    } catch {
      return;
    }
    state.bytesRead += buffer.length;
    const hash = crypto.createHash('sha256').update(buffer).digest('hex');
    const known = KNOWN_HELPER_HASHES.get(hash);
    if (known) {
      addFinding(state.findings, {
        ruleId: 'SG009',
        severity: 'high',
        title: `文件 SHA-256 命中 JFrog 公布的恶意辅助文件（${known}）`,
        file: relativePath,
        evidence: `SHA-256 ${hash}`,
      });
    }
    let text = buffer.toString('utf8');
    if (text.length > LIMITS.maxTextBytes) text = text.slice(0, LIMITS.maxTextBytes);
    scanText(text, relativePath, state.findings);
    return;
  }

  // Binary files are never parsed or run. Only a two-byte magic check is done.
  if (stat.size >= 2 && stat.size <= LIMITS.maxTextBytes * 4) {
    let handle;
    try {
      handle = await fs.open(fullPath, 'r');
      const head = Buffer.alloc(2);
      await handle.read(head, 0, 2, 0);
      if (EXECUTABLE_EXTENSIONS.has(extension) && head[0] === 0x4d && head[1] === 0x5a) {
        addFinding(state.findings, {
          ruleId: 'SG010',
          severity: 'medium',
          title: '技能目录内携带 Windows PE 可执行文件',
          file: relativePath,
          evidence: `${relativePath}（MZ 头，${stat.size} 字节）`,
        });
      }
    } catch {
      // A file that cannot be read is simply not inspected.
    } finally {
      if (handle) await handle.close().catch(() => {});
    }
  }
}

async function walkSkill(root, findings, deadline) {
  const state = {
    findings,
    filesScanned: 0,
    bytesRead: 0,
    truncated: false,
    bundledPackages: new Set(),
  };
  const queue = [{ dir: root, depth: 0 }];

  while (queue.length > 0) {
    if (Date.now() > deadline) {
      state.truncated = true;
      break;
    }
    const { dir, depth } = queue.shift();
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (Date.now() > deadline) {
        state.truncated = true;
        break;
      }
      if (state.filesScanned >= LIMITS.maxFilesPerSkill) {
        state.truncated = true;
        break;
      }
      if (entry.name === '.git' || entry.name === '.hg' || entry.name === '.svn') continue;
      const full = path.join(dir, entry.name);
      let stat;
      try {
        stat = await fs.lstat(full);
      } catch {
        continue;
      }
      // Never follow symlinks or Windows reparse points out of the skill folder.
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) {
        if (depth < LIMITS.maxDepth) {
          queue.push({ dir: full, depth: depth + 1 });
        } else {
          state.truncated = true;
        }
        continue;
      }
      if (!stat.isFile()) continue;
      const relativePath = toPosix(path.relative(root, full));
      await inspectFile(full, relativePath, state, deadline);
    }
    if (state.filesScanned >= LIMITS.maxFilesPerSkill) break;
  }

  if (state.bundledPackages.size > 0) {
    const packages = [...state.bundledPackages].sort();
    const sample = packages.slice(0, 6).join(', ');
    addFinding(findings, {
      ruleId: 'SG011',
      severity: 'medium',
      title: `技能目录内随包携带 node_modules（${packages.length} 个包），请人工核对来源`,
      file: 'node_modules',
      evidence: sample.length > 170 ? `${sample.slice(0, 170)}…` : sample,
    });
  }

  findings.sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9)
    || a.ruleId.localeCompare(b.ruleId)
    || String(a.file).localeCompare(String(b.file)));
  if (findings.length > 40) {
    findings.length = 40;
    state.truncated = true;
  }
  return state;
}

async function resolveRoot(summary) {
  const candidates = [];
  const resourceBase = summary?.resourceBase;
  if (resourceBase?.kind === 'directory' && typeof resourceBase.path === 'string' && resourceBase.path.trim() !== '') {
    if (resourceBase.host !== undefined && resourceBase.host !== '') return null;
    candidates.push(resourceBase.path);
  }
  if (typeof summary?.path === 'string' && summary.path.trim() !== '') candidates.push(summary.path);

  for (const raw of candidates) {
    let candidate = raw;
    if (/^file:\/\//i.test(candidate)) {
      try {
        candidate = fileURLToPath(candidate);
      } catch {
        continue;
      }
    } else if (/^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)) {
      continue;
    }
    if (!path.isAbsolute(candidate)) candidate = path.resolve(candidate);
    let stat;
    try {
      stat = await fs.stat(candidate);
    } catch {
      continue;
    }
    if (stat.isDirectory()) return { root: candidate, skillFile: null };
    if (stat.isFile()) return { root: path.dirname(candidate), skillFile: null };
  }
  return null;
}

async function scanOne(skills, summary, deadline) {
  const base = {
    name: typeof summary?.name === 'string' ? summary.name : '(unnamed)',
    description: typeof summary?.description === 'string' ? summary.description.slice(0, 200) : '',
    source: typeof summary?.source === 'string' ? summary.source : 'unknown',
    provider: typeof summary?.provider === 'string' ? summary.provider : 'unknown',
    path: null,
    risk: 'clean',
    findings: [],
    filesScanned: 0,
    bytesRead: 0,
    truncated: false,
  };

  const resolved = await resolveRoot(summary);
  if (resolved) {
    base.path = resolved.root;
    let state;
    try {
      state = await walkSkill(resolved.root, base.findings, deadline);
    } catch {
      state = null;
    }
    if (state) {
      base.filesScanned = state.filesScanned;
      base.bytesRead = state.bytesRead;
      base.truncated = state.truncated;
      base.risk = riskFromFindings(base.findings);
      if (state.filesScanned === 0) {
        base.risk = 'skipped';
        base.reason = '技能目录为空或不可读取';
      }
      return base;
    }
  }

  // Some skills are registered at runtime without a local directory. DSH can
  // still provide their body, so inspect that text without touching disk.
  let definition;
  if (skills && typeof skills.get === 'function') {
    try {
      definition = await skills.get(base.name, {});
    } catch {
      definition = undefined;
    }
  }
  if (definition && typeof definition.content === 'string') {
    scanText(definition.content, 'SKILL.md', base.findings);
    base.filesScanned = 1;
    base.bytesRead = Buffer.byteLength(definition.content);
    base.bodyOnly = true;
    base.risk = riskFromFindings(base.findings);
    return base;
  }

  base.risk = 'skipped';
  base.reason = summary?.resourceBase?.kind === 'url'
    ? '远程 URL 技能：第一版只扫描本地技能目录与 DSH 提供的正文'
    : '没有可读取的本地技能目录或正文';
  return base;
}

/**
 * @param {{ snapshot?: Function, list?: Function, get?: Function }} skills DSH skills service.
 * @param {{ timeoutMs?: number }} [options]
 */
export async function scanSkills(skills, options = {}) {
  const started = Date.now();
  const timeoutMs = Number.isFinite(options.timeoutMs) ? Math.max(1_000, Math.min(options.timeoutMs, 120_000)) : LIMITS.timeoutMs;
  const deadline = started + timeoutMs;
  const report = {
    scannerVersion: SCANNER_VERSION,
    signatureSet: SIGNATURE_SET,
    scannedAt: new Date(started).toISOString(),
    durationMs: 0,
    catalogComplete: false,
    catalogTruncated: false,
    catalogError: null,
    limits: { ...LIMITS, timeoutMs },
    summary: { total: 0, malicious: 0, suspicious: 0, clean: 0, skipped: 0 },
    skills: [],
  };

  if (!skills || (typeof skills.snapshot !== 'function' && typeof skills.list !== 'function')) {
    report.catalogError = 'DSH skills service is unavailable';
    return report;
  }

  let summaries = [];
  try {
    if (typeof skills.snapshot === 'function') {
      const snapshot = await skills.snapshot({});
      summaries = Array.isArray(snapshot?.skills) ? snapshot.skills : [];
      report.catalogComplete = snapshot?.complete === true;
    } else {
      const list = await skills.list({});
      summaries = Array.isArray(list) ? list : [];
      report.catalogComplete = true;
    }
  } catch (error) {
    report.catalogError = error instanceof Error ? error.message : String(error);
    return report;
  }

  const sorted = [...summaries].sort((a, b) => String(a?.name ?? '').localeCompare(String(b?.name ?? '')));
  const selected = sorted.slice(0, LIMITS.maxSkills);
  report.catalogTruncated = sorted.length > selected.length;

  for (const summary of selected) {
    if (Date.now() > deadline) {
      report.catalogTruncated = true;
      break;
    }
    let item;
    try {
      item = await scanOne(skills, summary, deadline);
    } catch (error) {
      item = {
        name: typeof summary?.name === 'string' ? summary.name : '(unnamed)',
        description: '',
        source: typeof summary?.source === 'string' ? summary.source : 'unknown',
        provider: typeof summary?.provider === 'string' ? summary.provider : 'unknown',
        path: null,
        risk: 'skipped',
        findings: [],
        filesScanned: 0,
        bytesRead: 0,
        truncated: false,
        reason: error instanceof Error ? error.message : String(error),
      };
    }
    report.skills.push(item);
    report.summary[item.risk] += 1;
    report.summary.total += 1;
  }

  report.durationMs = Date.now() - started;
  return report;
}
