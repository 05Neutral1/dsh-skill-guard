window.__ModuleLoader__.load({
  id: '@05neutral1/dsh-skill-guard',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'dsh-skill-guard';
    const PANEL_ID = 'dsh-skill-guard';
    const ROUTE = '/api/skill-guard/scan';

    const zh = {
      navLabel: '技能防护',
      title: '技能防护',
      subtitle: '只读巡检 DSH 加载的技能，识别 LeaderboardCoup 投毒特征与可疑的安装指令。只检查静态内容，不执行脚本、不修改文件、不上传数据。',
      rescan: '重新扫描',
      scanning: '扫描中…',
      lastScan: '上次扫描',
      duration: '耗时',
      total: '已检查',
      malicious: '高风险',
      suspicious: '可疑',
      clean: '正常',
      skipped: '跳过',
      tabAll: '全部',
      tabFlagged: '需关注',
      tabClean: '正常',
      tabSkipped: '跳过',
      bannerMalicious: '发现与已知投毒活动一致的高风险特征。请不要运行该技能的脚本，也不要继续信任它。',
      bannerSuspicious: '有技能需要人工核对。请检查命中原因和文件内容，再决定是否保留。',
      bannerClean: '本次没有命中已知的投毒特征。',
      bannerCleanHint: '这只代表静态规则没有发现异常，不代表技能绝对安全。',
      bannerEmpty: 'DSH 当前没有报告任何已加载的技能。',
      catalogWarning: '技能目录未完整加载，本次结果可能不完整。',
      catalogTruncated: '技能数量或扫描时间超过上限，部分技能未检查或未完整检查。',
      loadingTitle: '正在只读巡检 DSH 技能…',
      loadingHint: '不会执行技能中的任何代码。',
      errorTitle: '扫描请求失败',
      retry: '重试',
      emptyFilter: '这个分类下没有技能。',
      filesChecked: '已读文件',
      partial: '结果不完整',
      bodyOnly: '仅正文',
      noFindings: '未命中规则',
      evidence: '证据',
      footer: '只读扫描 · 不执行、不修改、不删除、不上传 · “正常”不等于绝对安全。',
      rules: '规则集',
      engine: '扫描器',
      riskMalicious: '高风险',
      riskSuspicious: '可疑',
      riskClean: '正常',
      riskSkipped: '跳过',
      skippedDetail: '未扫描原因',
      unexpectedError: '未知错误',
    };

    const en = {
      navLabel: 'Skill guard',
      title: 'Skill guard',
      subtitle: 'Read-only inspection of skills loaded by DSH for LeaderboardCoup indicators and suspicious run-on-install instructions. Checks static content only: no execution, no edits, no uploads.',
      rescan: 'Scan again',
      scanning: 'Scanning…',
      lastScan: 'Last scan',
      duration: 'Duration',
      total: 'Checked',
      malicious: 'High risk',
      suspicious: 'Suspicious',
      clean: 'Clean',
      skipped: 'Skipped',
      tabAll: 'All',
      tabFlagged: 'Needs attention',
      tabClean: 'Clean',
      tabSkipped: 'Skipped',
      bannerMalicious: 'High-risk indicators linked to the known poisoning campaign were found. Do not run this skill’s scripts or keep trusting it.',
      bannerSuspicious: 'Some skills need manual review. Inspect the matched rule and the file content before deciding whether to keep them.',
      bannerClean: 'No known poisoning indicators matched in this scan.',
      bannerCleanHint: 'This only means the static rules found nothing; it is not a guarantee that every skill is safe.',
      bannerEmpty: 'DSH currently reports no loaded skills.',
      catalogWarning: 'The skill catalog did not load completely; this result may be incomplete.',
      catalogTruncated: 'The skill count or scan time reached its limit; some skills were not inspected or only partially inspected.',
      loadingTitle: 'Inspecting DSH skills read-only…',
      loadingHint: 'No skill code is executed.',
      errorTitle: 'Scan request failed',
      retry: 'Retry',
      emptyFilter: 'No skills in this category.',
      filesChecked: 'files read',
      partial: 'partial result',
      bodyOnly: 'body only',
      noFindings: 'No rule matched',
      evidence: 'Evidence',
      footer: 'Read-only scan · no execution, edits, deletion or upload · “Clean” is not an absolute safety guarantee.',
      rules: 'Rule set',
      engine: 'Scanner',
      riskMalicious: 'High risk',
      riskSuspicious: 'Suspicious',
      riskClean: 'Clean',
      riskSkipped: 'Skipped',
      skippedDetail: 'Why it was skipped',
      unexpectedError: 'Unknown error',
    };

    const CSS = `
.sg-root {
  height: 100%;
  overflow: auto;
  box-sizing: border-box;
  padding: 30px 34px 36px;
  color: var(--dsw-alias-label-primary, #1f2329);
  font-family: inherit;
  -webkit-font-smoothing: antialiased;
}
.sg-inner { max-width: 1040px; margin: 0 auto; }
.sg-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; flex-wrap: wrap; }
.sg-heading { display: flex; align-items: center; gap: 14px; min-width: 0; }
.sg-logo {
  width: 50px; height: 50px; flex: none; border-radius: 15px;
  display: flex; align-items: center; justify-content: center;
  color: #2f7fa3; background: color-mix(in srgb, #2f7fa3 14%, transparent);
}
.sg-title { margin: 0; font-size: 24px; line-height: 1.25; font-weight: 650; letter-spacing: -0.01em; }
.sg-subtitle { margin: 7px 0 0; max-width: 690px; font-size: 13px; line-height: 1.6; color: var(--dsw-alias-label-secondary, #68707c); }
.sg-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding-top: 4px; }
.sg-updated { font-size: 12px; color: var(--dsw-alias-label-tertiary, #858c96); line-height: 1.5; text-align: right; }
.sg-btn {
  appearance: none; border: 0; cursor: pointer; font: inherit; font-size: 13px; font-weight: 550;
  color: var(--dsw-alias-label-primary-foreground, #fff);
  background: var(--dsw-alias-button-primary-fill, #2f6f8f);
  border-radius: 9px; padding: 8px 15px; line-height: 1.4; white-space: nowrap;
  transition: filter .15s ease, opacity .15s ease;
}
.sg-btn:hover:not(:disabled) { filter: brightness(1.07); }
.sg-btn:disabled { opacity: .55; cursor: default; }
.sg-btn:focus-visible, .sg-tab:focus-visible { outline: 2px solid #2f7fa3; outline-offset: 2px; }
.sg-banner {
  margin-top: 22px; padding: 14px 16px; border-radius: 12px; border: 1px solid transparent;
  font-size: 13px; line-height: 1.6; display: flex; gap: 11px; align-items: flex-start;
}
.sg-banner strong { font-weight: 650; }
.sg-banner-icon { flex: none; margin-top: 2px; }
.sg-banner.malicious { color: #b4232c; background: rgba(209, 67, 67, .09); border-color: rgba(209, 67, 67, .28); }
.sg-banner.suspicious { color: #98600a; background: rgba(202, 138, 4, .1); border-color: rgba(202, 138, 4, .3); }
.sg-banner.clean { color: #15734b; background: rgba(31, 143, 95, .09); border-color: rgba(31, 143, 95, .26); }
.sg-banner.neutral { color: var(--dsw-alias-label-secondary, #68707c); background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.06)); border-color: var(--dsw-alias-border-l1, rgba(128,128,128,.2)); }
.sg-banner small { display: block; margin-top: 2px; font-size: 12px; opacity: .86; }
.sg-warn {
  margin-top: 10px; padding: 10px 14px; border-radius: 10px; font-size: 12px; line-height: 1.55;
  color: #98600a; background: rgba(202, 138, 4, .09); border: 1px solid rgba(202, 138, 4, .24);
}
.sg-stats { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; margin: 18px 0 22px; }
.sg-stat {
  padding: 13px 15px 12px; border-radius: 13px;
  background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.055));
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.17));
}
.sg-stat-label { font-size: 12px; color: var(--dsw-alias-label-secondary, #68707c); margin-bottom: 5px; }
.sg-stat-num { font-size: 25px; line-height: 1.15; font-weight: 650; font-variant-numeric: tabular-nums; }
.sg-stat.malicious .sg-stat-num { color: #c5323d; }
.sg-stat.suspicious .sg-stat-num { color: #ad6b06; }
.sg-stat.clean .sg-stat-num { color: #177f54; }
.sg-stat.skipped .sg-stat-num { color: var(--dsw-alias-label-secondary, #68707c); }
.sg-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 13px; }
.sg-tab {
  appearance: none; font: inherit; font-size: 13px; cursor: pointer; line-height: 1.4;
  color: var(--dsw-alias-label-secondary, #68707c); background: transparent;
  border: 1px solid transparent; border-radius: 9px; padding: 6px 11px;
}
.sg-tab:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.09)); color: var(--dsw-alias-label-primary, #1f2329); }
.sg-tab[aria-selected="true"] {
  color: var(--dsw-alias-label-primary, #1f2329); font-weight: 600;
  background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.08));
  border-color: var(--dsw-alias-border-l1, rgba(128,128,128,.2));
}
.sg-tab-count { margin-left: 5px; opacity: .68; font-variant-numeric: tabular-nums; }
.sg-list { display: flex; flex-direction: column; gap: 10px; }
.sg-card {
  border-radius: 13px; padding: 14px 16px 15px;
  background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.055));
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.17));
  border-left: 3px solid transparent;
}
.sg-card.malicious { border-left-color: #d14343; }
.sg-card.suspicious { border-left-color: #d49416; }
.sg-card.clean { border-left-color: #2a9d6f; }
.sg-card.skipped { border-left-color: var(--dsw-alias-border-l2, #b6bcc4); }
.sg-card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.sg-name { margin: 0; font-size: 15px; line-height: 1.45; font-weight: 620; word-break: break-word; }
.sg-badge {
  flex: none; display: inline-flex; align-items: center; gap: 5px; border-radius: 999px;
  font-size: 11px; line-height: 1.4; font-weight: 600; padding: 3px 9px;
}
.sg-badge.malicious { color: #b4232c; background: rgba(209, 67, 67, .13); }
.sg-badge.suspicious { color: #98600a; background: rgba(202, 138, 4, .15); }
.sg-badge.clean { color: #15734b; background: rgba(31, 143, 95, .13); }
.sg-badge.skipped { color: var(--dsw-alias-label-secondary, #68707c); background: rgba(128,128,128,.14); }
.sg-meta { margin-top: 5px; font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-tertiary, #7b838e); display: flex; flex-wrap: wrap; gap: 4px 12px; }
.sg-path {
  margin-top: 5px; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary, #7b838e);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; word-break: break-all;
}
.sg-reason { margin-top: 8px; font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-secondary, #68707c); }
.sg-findings { display: flex; flex-direction: column; gap: 8px; margin-top: 12px; }
.sg-finding {
  border-radius: 9px; padding: 9px 11px; font-size: 12px; line-height: 1.55;
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1, #fff) 68%, transparent);
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.16));
}
.sg-finding-head { display: flex; align-items: baseline; gap: 7px; flex-wrap: wrap; }
.sg-rule { flex: none; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10px; font-weight: 600; border-radius: 5px; padding: 1px 5px; background: rgba(128,128,128,.13); color: var(--dsw-alias-label-secondary, #68707c); }
.sg-rule.high { color: #b4232c; background: rgba(209, 67, 67, .12); }
.sg-rule.medium { color: #98600a; background: rgba(202, 138, 4, .14); }
.sg-finding-title { font-weight: 585; }
.sg-finding-loc { margin-top: 4px; color: var(--dsw-alias-label-tertiary, #7b838e); word-break: break-all; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; }
.sg-evidence {
  display: block; margin-top: 5px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; line-height: 1.55;
  white-space: pre-wrap; word-break: break-all; overflow-wrap: anywhere;
  color: var(--dsw-alias-label-secondary, #68707c); background: rgba(128,128,128,.07);
  border-radius: 6px; padding: 5px 7px;
}
.sg-evidence-label { font-weight: 600; margin-right: 5px; opacity: .8; }
.sg-empty { text-align: center; padding: 28px 16px; font-size: 13px; color: var(--dsw-alias-label-tertiary, #7b838e); border: 1px dashed var(--dsw-alias-border-l2, rgba(128,128,128,.28)); border-radius: 13px; }
.sg-loading { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 9px; min-height: 300px; text-align: center; }
.sg-spinner { width: 26px; height: 26px; border-radius: 50%; border: 2.5px solid rgba(128,128,128,.22); border-top-color: #2f7fa3; animation: sg-spin .8s linear infinite; }
@keyframes sg-spin { to { transform: rotate(360deg); } }
.sg-loading-title { font-size: 14px; font-weight: 600; }
.sg-loading-hint { font-size: 12px; color: var(--dsw-alias-label-tertiary, #7b838e); }
.sg-error { padding: 16px; border-radius: 12px; background: rgba(209, 67, 67, .08); border: 1px solid rgba(209, 67, 67, .25); color: #b4232c; font-size: 13px; line-height: 1.6; }
.sg-error-actions { margin-top: 10px; }
.sg-footer { margin-top: 20px; padding-top: 13px; border-top: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.17)); font-size: 11px; line-height: 1.6; color: var(--dsw-alias-label-tertiary, #858c96); display: flex; flex-wrap: wrap; gap: 4px 14px; justify-content: space-between; }
@media (max-width: 760px) {
  .sg-root { padding: 20px 16px 28px; }
  .sg-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sg-updated { text-align: left; }
}
@media (prefers-reduced-motion: reduce) {
  .sg-spinner { animation-duration: 2.4s; }
  .sg-btn { transition: none; }
}
`;

    function ShieldMark({ size = 22, strokeWidth = 1.9 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block' },
      },
      h('path', { d: 'M12 3.2 5.4 5.7v5.5c0 4.3 2.7 7.9 6.6 10.4 3.9-2.5 6.6-6.1 6.6-10.4V5.7L12 3.2Z' }),
      h('path', { d: 'm8.8 12.1 2.2 2.2 4.3-4.5' }));
    }

    function PanelIcon({ size = 18 }) {
      return h(ShieldMark, { size, strokeWidth: 1.8 });
    }

    function StatusBanner({ tone, title, hint }) {
      const icon = tone === 'clean'
        ? h('path', { d: 'm5 12.5 4.2 4.2L19 7' })
        : tone === 'malicious' || tone === 'suspicious'
          ? h('path', { d: 'M12 8v5m0 3.2v.1' })
          : h('path', { d: 'M12 11v5m0-8.2v.1' });
      return h('div', { className: `sg-banner ${tone}`, role: tone === 'malicious' ? 'alert' : 'status' },
        h('svg', { className: 'sg-banner-icon', width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, icon),
        h('div', null, h('strong', null, title), hint ? h('small', null, hint) : null));
    }

    function SkillCard({ skill, t }) {
      const risk = ['malicious', 'suspicious', 'clean', 'skipped'].includes(skill.risk) ? skill.risk : 'skipped';
      const badgeLabel = risk === 'malicious' ? t('riskMalicious')
        : risk === 'suspicious' ? t('riskSuspicious')
          : risk === 'clean' ? t('riskClean') : t('riskSkipped');
      const meta = [];
      meta.push(`${skill.source} / ${skill.provider}`);
      meta.push(`${skill.filesScanned} ${t('filesChecked')}`);
      if (skill.bodyOnly) meta.push(t('bodyOnly'));
      if (skill.truncated) meta.push(t('partial'));

      return h('article', { className: `sg-card ${risk}` },
        h('div', { className: 'sg-card-head' },
          h('h3', { className: 'sg-name' }, skill.name),
          h('span', { className: `sg-badge ${risk}` }, badgeLabel)),
        h('div', { className: 'sg-meta' }, meta.map((part, index) => h('span', { key: index }, part))),
        skill.path ? h('div', { className: 'sg-path', title: skill.path }, skill.path) : null,
        risk === 'skipped' && skill.reason ? h('div', { className: 'sg-reason' }, `${t('skippedDetail')}：${skill.reason}`) : null,
        skill.findings && skill.findings.length > 0
          ? h('div', { className: 'sg-findings' }, skill.findings.map((finding, index) => h('div', { className: 'sg-finding', key: `${finding.ruleId}-${index}` },
            h('div', { className: 'sg-finding-head' },
              h('span', { className: `sg-rule ${finding.severity}` }, finding.ruleId),
              h('span', { className: 'sg-finding-title' }, finding.title)),
            finding.file ? h('div', { className: 'sg-finding-loc' }, `${finding.file}${finding.line ? `:${finding.line}` : ''}`) : null,
            finding.evidence ? h('code', { className: 'sg-evidence' },
              h('span', { className: 'sg-evidence-label' }, `${t('evidence')}：`), finding.evidence) : null)))
          : null);
    }

    function SkillGuardPanel({ t, subscribe }) {
      const [state, setState] = React.useState({ loading: true, report: null, error: null });
      const [filter, setFilter] = React.useState('all');
      const [, setLocaleTick] = React.useState(0);
      const requestSeq = React.useRef(0);
      const mounted = React.useRef(true);

      React.useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
      }, []);

      React.useEffect(() => {
        if (typeof subscribe !== 'function') return undefined;
        return subscribe(() => { if (mounted.current) setLocaleTick((n) => n + 1); });
      }, [subscribe]);

      const scan = React.useCallback(async () => {
        const seq = requestSeq.current + 1;
        requestSeq.current = seq;
        setState((previous) => ({ loading: true, report: previous.report, error: null }));
        try {
          const response = await fetch(ROUTE, {
            method: 'GET',
            credentials: 'same-origin',
            cache: 'no-store',
            headers: { accept: 'application/json' },
          });
          let body = null;
          try { body = await response.json(); } catch { body = null; }
          if (!response.ok || !body || body.ok !== true || !body.report) {
            const detail = body && typeof body.error === 'string' ? body.error : `HTTP ${response.status}`;
            throw new Error(detail);
          }
          if (requestSeq.current === seq && mounted.current) {
            setState({ loading: false, report: body.report, error: null });
          }
        } catch (error) {
          if (requestSeq.current === seq && mounted.current) {
            setState((previous) => ({
              loading: false,
              report: previous.report,
              error: error instanceof Error ? error.message : t('unexpectedError'),
            }));
          }
        }
      }, [t]);

      React.useEffect(() => { scan(); }, [scan]);

      const report = state.report;
      const summary = report ? report.summary : null;
      const flagged = summary ? summary.malicious + summary.suspicious : 0;
      const updated = report ? new Date(report.scannedAt) : null;
      const updatedText = updated && !Number.isNaN(updated.getTime()) ? updated.toLocaleString() : '';

      const tabs = [
        { id: 'all', label: t('tabAll'), count: summary ? summary.total : 0 },
        { id: 'flagged', label: t('tabFlagged'), count: flagged },
        { id: 'clean', label: t('tabClean'), count: summary ? summary.clean : 0 },
        { id: 'skipped', label: t('tabSkipped'), count: summary ? summary.skipped : 0 },
      ];
      const riskOrder = { malicious: 0, suspicious: 1, clean: 2, skipped: 3 };
      const skills = report ? report.skills.slice().sort((a, b) => (riskOrder[a.risk] ?? 9) - (riskOrder[b.risk] ?? 9)
        || String(a.name).localeCompare(String(b.name))) : [];
      const visible = skills.filter((skill) => {
        if (filter === 'all') return true;
        if (filter === 'flagged') return skill.risk === 'malicious' || skill.risk === 'suspicious';
        return skill.risk === filter;
      });

      let banner = null;
      if (report && !report.catalogError && summary) {
        if (summary.malicious > 0) banner = h(StatusBanner, { tone: 'malicious', title: t('bannerMalicious') });
        else if (summary.suspicious > 0) banner = h(StatusBanner, { tone: 'suspicious', title: t('bannerSuspicious') });
        else if (summary.total === 0) banner = h(StatusBanner, { tone: 'neutral', title: t('bannerEmpty') });
        else banner = h(StatusBanner, { tone: 'clean', title: t('bannerClean'), hint: t('bannerCleanHint') });
      }

      const header = h('header', { className: 'sg-header' },
        h('div', { className: 'sg-heading' },
          h('div', { className: 'sg-logo' }, h(ShieldMark, { size: 28, strokeWidth: 1.8 })),
          h('div', null,
            h('h1', { className: 'sg-title' }, t('title')),
            h('p', { className: 'sg-subtitle' }, t('subtitle')))),
        h('div', { className: 'sg-actions' },
          updatedText ? h('div', { className: 'sg-updated' }, `${t('lastScan')} ${updatedText}`, report ? ` · ${t('duration')} ${report.durationMs} ms` : '') : null,
          h('button', { type: 'button', className: 'sg-btn', onClick: scan, disabled: state.loading }, state.loading ? t('scanning') : t('rescan'))));

      return h('div', { className: 'sg-root' },
        h('div', { className: 'sg-inner' }, header,
          state.loading && !report ? h('div', { className: 'sg-loading', role: 'status', 'aria-live': 'polite' },
            h('div', { className: 'sg-spinner', 'aria-hidden': true }),
            h('div', { className: 'sg-loading-title' }, t('loadingTitle')),
            h('div', { className: 'sg-loading-hint' }, t('loadingHint'))) : null,
          state.error ? h('div', { className: 'sg-error', role: 'alert', style: { marginTop: '18px' } },
            h('div', null, `${t('errorTitle')}：${state.error}`),
            h('div', { className: 'sg-error-actions' },
              h('button', { type: 'button', className: 'sg-btn', onClick: scan, disabled: state.loading }, t('retry')))) : null,
          report && report.catalogError ? h('div', { className: 'sg-error', role: 'alert', style: { marginTop: '18px' } },
            h('div', null, `${t('errorTitle')}：${report.catalogError}`)) : null,
          report && !report.catalogError ? h(React.Fragment, null,
            banner,
            report.catalogComplete === false ? h('div', { className: 'sg-warn' }, t('catalogWarning')) : null,
            report.catalogTruncated ? h('div', { className: 'sg-warn' }, t('catalogTruncated')) : null,
            summary ? h('div', { className: 'sg-stats' },
              [
                ['total', summary.total, ''],
                ['malicious', summary.malicious, 'malicious'],
                ['suspicious', summary.suspicious, 'suspicious'],
                ['clean', summary.clean, 'clean'],
                ['skipped', summary.skipped, 'skipped'],
              ].map(([key, value, tone]) => h('div', { className: `sg-stat ${tone}`, key },
                h('div', { className: 'sg-stat-label' }, t(key)),
                h('div', { className: 'sg-stat-num' }, String(value))))) : null,
            h('div', { className: 'sg-tabs', role: 'tablist', 'aria-label': t('title') },
              tabs.map((tab) => h('button', {
                key: tab.id, type: 'button', role: 'tab', className: 'sg-tab',
                'aria-selected': filter === tab.id ? 'true' : 'false',
                onClick: () => setFilter(tab.id),
              }, tab.label, h('span', { className: 'sg-tab-count' }, String(tab.count))))),
            visible.length > 0
              ? h('div', { className: 'sg-list', role: 'list' }, visible.map((skill) => h('div', { role: 'listitem', key: skill.name }, h(SkillCard, { skill, t }))))
              : h('div', { className: 'sg-empty' }, t('emptyFilter')),
            h('footer', { className: 'sg-footer' },
              h('span', null, t('footer')),
              h('span', null, `${t('engine')} v${report.scannerVersion} · ${t('rules')} ${report.signatureSet}`))) : null));
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const locale = ctx.get('locale');
        if (locale) {
          ctx.effect(() => locale.register(NS, 'zh', zh), 'dsh-skill-guard: locale zh');
          ctx.effect(() => locale.register(NS, 'en', en), 'dsh-skill-guard: locale en');
        }
        const fallbackDict = typeof navigator !== 'undefined' && /^zh/i.test(navigator.language || '') ? zh : en;
        const bound = locale && typeof locale.bind === 'function' ? locale.bind(NS) : null;
        const t = (key) => {
          if (bound) {
            try {
              const value = bound(key);
              if (typeof value === 'string' && value !== key) return value;
            } catch {
              // Fall through to the local dictionary.
            }
          }
          return fallbackDict[key] ?? zh[key] ?? key;
        };
        const subscribe = locale && typeof locale.subscribe === 'function' ? (fn) => locale.subscribe(fn) : null;
        const label = () => {
          if (bound) {
            try {
              const value = bound('navLabel');
              if (typeof value === 'string' && value !== 'navLabel') return value;
            } catch {
              // Use fallback label.
            }
          }
          return fallbackDict.navLabel;
        };

        ctx.effect(() => {
          if (typeof document === 'undefined' || !document.head) return undefined;
          const style = document.createElement('style');
          style.id = 'dsh-skill-guard-style';
          style.textContent = CSS;
          document.head.appendChild(style);
          return () => { style.remove(); };
        }, 'dsh-skill-guard: styles');

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 46,
          label,
        }, (props) => h(PanelIcon, { size: props && props.size ? props.size : 18 })));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, () => h(SkillGuardPanel, { t, subscribe })));
      },
    };
  },
});
