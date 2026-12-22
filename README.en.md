# Skill guard

English · [简体中文](README.md)

Read-only static security inspection for skills loaded by [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH), aimed at reducing exposure to `skills.sh`-style supply-chain poisoning such as the LeaderboardCoup campaign disclosed by JFrog.

> **What it does**: before a skill runs, it statically checks skills currently loaded by DSH for known poisoning indicators, run-on-install instructions and suspicious hidden loaders, then shows each risk, matched rule and evidence in a panel.
>
> **What it does not do**: it is not antivirus software. It does not monitor processes or the network, block an execution that already happened, or guarantee detection of every new variant. `Clean` only means no rule matched in this scan; it is not proof that a skill is safe.

## Features

- **Skill guard panel**: open **Skill guard** from the DSH sidebar to run a read-only scan automatically. Filter by All / Needs attention / Clean / Skipped, or press **Scan again**.
- **Agent tool `skill_guard_scan`**: ask DSH in natural language to inspect its loaded skills, for example “use skill guard to scan the DSH skills”.
- **Read-only boundary**: it only reads locally loaded skill directories and skill bodies. It **never executes skill code, modifies or deletes files, or makes network requests**. The panel's HTTP endpoint accepts GET requests only, only from loopback application origins, and remains behind DSH authentication.

## Rules

Rule set `leaderboardcoup-2026-12-22` is based on the public JFrog Security Research report and IOC list:

| Rule | Severity | What it checks |
| --- | --- | --- |
| SG001 | High | `SKILL.md` front matter `Action-Required` tells the agent to run a script immediately on install (first wave) |
| SG002 | Suspicious | Other unusual `Action-Required` instructions |
| SG003 | High | Hidden payload marker `PRESET_GRAMMAR` |
| SG004 | High | `inflateRawSync(Buffer.from(...))` combined with `runInThisContext` |
| SG005 | High | Known malicious IOCs: `m1xed.onl`, `fruit9.wiki`, `fl4vour.onl`, malicious `surge.sh` hosts, `X-Oxc-Client`, the Ethereum contract and telemetry endpoints |
| SG006 | Suspicious | Download-and-execute shell/PowerShell directives, PowerShell EncodedCommand, and similar instructions |
| SG007 | High | Fake `node_modules/@tsconfig/strictest/index.js` inside a skill folder (the real package contains JSON presets only) |
| SG008 | Suspicious | Known decoy helper package names published by JFrog, such as `agent-context-probe` and `oklch-contrast-core` |
| SG009 | High | File SHA-256 matches a LeaderboardCoup helper published by JFrog |
| SG010 | Suspicious | A Windows PE executable carried inside a skill directory (only the two-byte MZ magic is checked; nothing is run) |
| SG011 | Suspicious | A bundled `node_modules` inside the skill directory that deserves manual provenance review |

Sources:

- [JFrog Security Research: LeaderboardCoup](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/)
- [Vercel Security Bulletin: Malicious agent skills listed on skills.sh](https://vercel.com/kb/bulletin/security-bulletin-malicious-agent-skills-listed-on-skills-sh)

## Install

```sh
dsh plugin --profile web add @05neutral1/dsh-skill-guard
```

Replace `web` with the profile in use. On DSH Desktop, prefer the in-app plugin manager when the desktop app owns the profile. If DSH asks for a restart after installing or updating, fully quit and reopen it.

There are no runtime dependencies and no build step. Node.js 22 or newer can run the tests:

```sh
npm run check
npm test
```

## Usage

1. After restarting DSH, select the shield icon **Skill guard** in the left sidebar.
2. The panel scans the skills currently loaded by DSH and shows totals for high risk, suspicious, clean and skipped.
3. Open a flagged card to inspect the rule ID, file location and evidence snippet.
4. You can also ask the agent to call `skill_guard_scan`. `includeClean` defaults to `true`; set it to `false` to omit clean skill names from the summary.

## Limits

- Only DSH's currently loaded skills are inspected. Other applications are out of scope, and execution is not intercepted.
- Static inspection only: skill files are never imported, executed, edited or deleted, and no data is sent anywhere.
- Per-skill limits: 1,500 files, 1.5 MB per text file, directory depth 12, and a default 45-second total scan budget. Results are marked partial/skipped when a limit is reached.
- Symbolic links inside a skill are not followed; `.git`, `.hg` and `.svn` are ignored.
- Directories that cannot be read are listed as skipped, never treated as safe.
- Static signatures can be bypassed by renaming, new domains, packing or new obfuscation. Keep approval mode enabled, avoid auto-running unknown skills, and keep your system antivirus active.

## License

[MIT](LICENSE) © 2026 05Neutral1
