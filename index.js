/**
 * Host half of dsh-skill-guard.
 *
 * Registers one read-only agent tool and one loopback-only GET route that the
 * Skill guard page calls. Both entry points run the same scanner.
 */
import { scanSkills, SCANNER_VERSION } from './scanner.js';

export const name = 'dsh-skill-guard';
export const inject = ['tools', 'webServer', 'skills'];

// The web server matches a prefix route when the request path is the prefix
// itself or starts with `${prefix}/`. Keep this without a trailing slash:
// `/api/skill-guard/` would require `/api/skill-guard//scan` and never match.
const ROUTE_PREFIX = '/api/skill-guard';
const APP_SCHEME = 'dsh-app://';
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]', '::1', '::ffff:127.0.0.1']);

const sendJson = (res, status, value) => {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  });
  res.end(body);
};

function hostName(host) {
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    return end === -1 ? host : host.slice(0, end + 1);
  }
  const colon = host.lastIndexOf(':');
  return colon === -1 ? host : host.slice(0, colon);
}

function fromLoopback(req) {
  const address = req.socket && typeof req.socket.remoteAddress === 'string' ? req.socket.remoteAddress : '';
  if (address !== '' && LOOPBACK_HOSTS.has(address)) return true;
  const host = req.headers.host;
  if (typeof host !== 'string' || host === '') return false;
  return LOOPBACK_HOSTS.has(hostName(host));
}

/** Read-only local route: still refuse non-loopback peers and foreign origins. */
function fromTrustedUi(req) {
  if (!fromLoopback(req)) return false;
  const origin = req.headers.origin;
  if (typeof origin !== 'string' || origin === '' || origin === 'null') return true;
  if (origin.startsWith(APP_SCHEME)) return true;
  let host = '';
  try {
    host = new URL(origin).hostname;
  } catch {
    return false;
  }
  return LOOPBACK_HOSTS.has(host) || LOOPBACK_HOSTS.has(`[${host}]`);
}

function formatReport(report, includeClean = true) {
  const lines = [];
  lines.push(`DSH 技能防护 · 只读静态巡检（扫描器 v${report.scannerVersion}）`);
  lines.push(`扫描时间：${report.scannedAt}　耗时：${report.durationMs} ms`);
  if (report.catalogError) {
    lines.push(`无法读取 DSH 技能目录：${report.catalogError}`);
    return lines.join('\n');
  }
  const { total, malicious, suspicious, clean, skipped } = report.summary;
  lines.push(`共 ${total} 个 DSH 技能：高风险 ${malicious} · 可疑 ${suspicious} · 正常 ${clean} · 跳过 ${skipped}`);
  if (!report.catalogComplete) lines.push('注意：DSH 技能目录本次未完整加载，结果可能不完整。');
  if (report.catalogTruncated) lines.push('注意：技能数量超过扫描上限或达到时间上限，部分技能未检查。');
  lines.push('');

  const flagged = report.skills.filter((s) => s.risk === 'malicious' || s.risk === 'suspicious');
  if (flagged.length === 0) {
    lines.push('未命中已知高风险或可疑特征。');
  } else {
    for (const skill of flagged) {
      const tag = skill.risk === 'malicious' ? '高风险' : '可疑';
      const where = skill.path ? ` — ${skill.path}` : '';
      lines.push(`[${tag}] ${skill.name}（${skill.source} / ${skill.provider}，检查 ${skill.filesScanned} 个文件${skill.truncated ? '，结果不完整' : ''}）${where}`);
      for (const finding of skill.findings) {
        const loc = finding.file ? ` @ ${finding.file}${finding.line ? `:${finding.line}` : ''}` : '';
        lines.push(`  - [${finding.ruleId}/${finding.severity}] ${finding.title}${loc}`);
        if (finding.evidence) lines.push(`    证据：${finding.evidence}`);
      }
      lines.push('');
    }
  }

  if (includeClean) {
    const cleanSkills = report.skills.filter((s) => s.risk === 'clean');
    if (cleanSkills.length > 0) {
      lines.push(`本次未命中规则（${cleanSkills.length}）：${cleanSkills.map((s) => s.name).join('、')}`);
    }
  }
  const skippedSkills = report.skills.filter((s) => s.risk === 'skipped');
  if (skippedSkills.length > 0) {
    lines.push('');
    lines.push('跳过：');
    for (const skill of skippedSkills) lines.push(`  - ${skill.name}：${skill.reason ?? '没有可扫描的本地内容'}`);
  }
  lines.push('');
  lines.push('说明：只读取 DSH 当前加载的技能，不执行脚本、不修改或删除文件、不联网。“正常”仅表示本次未命中规则，不能保证绝对安全。');
  return lines.join('\n');
}

export function apply(ctx) {
  let inFlight = null;
  const runScan = () => {
    if (!inFlight) {
      inFlight = scanSkills(ctx.skills).finally(() => {
        inFlight = null;
      });
    }
    return inFlight;
  };

  const handle = async (req, res) => {
    if (req.method !== 'GET') {
      sendJson(res, 405, { ok: false, code: 'method-not-allowed', error: 'method not allowed' });
      return;
    }
    if (!fromTrustedUi(req)) {
      sendJson(res, 403, { ok: false, code: 'origin-rejected', error: 'origin rejected' });
      return;
    }
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const tail = url.pathname.startsWith(`${ROUTE_PREFIX}/`)
        ? url.pathname.slice(ROUTE_PREFIX.length + 1)
        : '';
      if (tail !== 'scan' && tail !== 'scan/') {
        sendJson(res, 404, { ok: false, code: 'not-found', error: 'unknown action' });
        return;
      }
      const report = await runScan();
      sendJson(res, 200, { ok: true, report });
    } catch (error) {
      sendJson(res, 500, {
        ok: false,
        code: 'internal',
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: ROUTE_PREFIX, handler: handle }),
    'dsh-skill-guard: routes',
  );

  ctx.effect(
    () =>
      ctx.tools.register({
        name: 'skill_guard_scan',
        description:
          'Read-only static security scan of the skills currently loaded by DeepSeek Harness (DSH). ' +
          'Checks for LeaderboardCoup / skills.sh supply-chain indicators published by JFrog: run-on-install ' +
          'instructions in SKILL.md, the PRESET_GRAMMAR hidden loader, inflateRawSync + runInThisContext, ' +
          'known malicious helper hashes and package names, a fake bundled @tsconfig/strictest/index.js, ' +
          'bundled node_modules, embedded Windows executables, download-and-execute directives, and known ' +
          'malicious domains, contract address and telemetry endpoints. It only reads bytes: it never executes ' +
          'skills or scripts, never modifies or deletes files, and never uses the network. Use this when the ' +
          'user asks whether DSH skills are safe or wants a preventive skill check; report every malicious or ' +
          'suspicious item and explain that a clean result is not an absolute guarantee.',
        parameters: {
          type: 'object',
          properties: {
            includeClean: {
              type: 'boolean',
              description: 'Include the names of skills with no findings in the text summary. Defaults to true.',
            },
          },
          additionalProperties: false,
        },
        output: {
          schema: { type: 'string' },
          render: (args, value) => [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
        },
        timeoutMs: 120_000,
        isConcurrencySafe: () => true,
        presentCall: (args) => ({
          card: 'generic',
          title: 'Skill guard: scan DSH skills',
          kind: 'skill-guard',
          rawInput: args ?? {},
        }),
        async execute(args) {
          const report = await runScan();
          return formatReport(report, args?.includeClean !== false);
        },
      }),
    `dsh-skill-guard: scanner tool v${SCANNER_VERSION}`,
  );
}
