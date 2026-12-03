#!/usr/bin/env node
'use strict';
// Runs the historical tools/test_*.cjs scripts and compares each result with
// tools/legacy-tests.manifest.json.
//
// * Every script runs inside a throw-away copy of site/, so scripts that write
//   result files (see docs/ANALYSE-TIEFE-2026-12-02.md, W1) cannot change the repository.
// * Exit code 1 when a script that is expected to pass fails, or when a script is
//   missing from the manifest (so the classification stays complete).
// * Scripts that are expected to fail (original photos or git history missing from the
//   privacy-sanitised export, outdated harness, ...) are listed but do not fail the run.
//
// A manifest entry may carry timeoutSeconds for a script that needs longer than --timeout.
// expect "slow" marks a script whose duration varies too much between machines to enforce.
// Usage: node tools/run-legacy-tests.cjs [--jobs N] [--timeout SECONDS] [--only REGEX]
//                                         [--json FILE] [--update] [--strict]
//   --update  rewrite the manifest from the current results (keeps notes already written)
//   --strict  also fail when a script expected to fail now passes
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawn} = require('node:child_process');

const siteRoot = path.join(__dirname, '..');
const manifestPath = path.join(__dirname, 'legacy-tests.manifest.json');
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
};
const jobs = Math.max(1, Number(option('--jobs', os.cpus().length)) || 1);
const timeoutMs = Math.max(5, Number(option('--timeout', 120)) || 120) * 1000;
const only = option('--only', null) ? new RegExp(option('--only')) : null;
const jsonOut = option('--json', null);
const update = args.includes('--update');
const strict = args.includes('--strict');

const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {tests: {}};
const scripts = fs.readdirSync(__dirname).filter(n => /^test_.*\.cjs$/.test(n)).sort();
const selected = scripts.filter(n => !only || only.test(n));

// Heuristic classification of a failure from its output; only used to propose
// manifest entries. A human has to review the result of --update.
function classify(status, text) {
  if (status === 'timeout') return 'slow';
  if (/Cannot find module .*playwright/.test(text)) return 'needs-playwright';
  if (/Command failed: git |git show /.test(text)) return 'needs-git-history';
  if (/ENOENT[^\n]*assets[\\/]media[\\/]/.test(text)) return 'needs-original-photos';
  if (/ENOENT[^\n]*tools[\\/]/.test(text)) return 'missing-input-file';
  if (/HOPE_PHOTO_KEY/.test(text)) return 'needs-input';
  if (/privacy-material\.svg/.test(text)) return 'needs-original-photos';
  if (/MutationObserver is not defined|__audit is not defined|Cannot read properties of undefined/.test(text)) return 'harness-outdated';
  if (/AssertionError|ERR_ASSERTION/.test(text)) return 'assertion-differs';
  return 'unclassified';
}

// One readable line from the failure output, for the manifest.
function noteFrom(text) {
  const clean = text.replace(/\u001b\[[0-9;]*m/g, '');
  const patterns = [
    /AssertionError[^\n]*?:\s*([^\n]+)/,
    /^(?:TypeError|ReferenceError|SyntaxError|RangeError|Error):\s*([^\n]+)/m,
    /^(Error: [^\n]+)/m,
  ];
  for (const pattern of patterns) {
    const match = clean.match(pattern);
    if (match) return match[1].replace(/\s+/g, ' ').trim().slice(0, 160);
  }
  return '';
}

function snapshot(root) {
  const out = new Map();
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else {
        const stat = fs.statSync(full);
        out.set(path.relative(root, full), `${stat.size}:${stat.mtimeMs}`);
      }
    }
  })(root);
  return out;
}

function runOne(workRoot, name, limitMs) {
  return new Promise(resolve => {
    const started = Date.now();
    const child = spawn(process.execPath, [path.join(workRoot, 'tools', name)], {
      cwd: workRoot, env: {...process.env, NO_COLOR: '1'}, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let text = '';
    const keep = chunk => { text = (text + chunk).slice(-6000); };
    child.stdout.on('data', keep);
    child.stderr.on('data', keep);
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, limitMs);
    child.on('close', code => {
      clearTimeout(timer);
      const status = timedOut ? 'timeout' : code === 0 ? 'pass' : 'fail';
      resolve({name, status, seconds: +((Date.now() - started) / 1000).toFixed(1), text});
    });
  });
}

(async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'hope-legacy-'));
  fs.cpSync(siteRoot, work, {recursive: true, filter: src => !/[\\/](node_modules|\.git)([\\/]|$)/.test(src)});
  const before = snapshot(work);
  console.log(`Running ${selected.length} scripts, ${jobs} at a time, timeout ${timeoutMs / 1000} s, in ${work}`);

  const results = [];
  let next = 0;
  await Promise.all(Array.from({length: jobs}, async () => {
    while (next < selected.length) {
      const name = selected[next++];
      const entry = (manifest.tests || {})[name];
      const own = entry?.expect === 'pass' ? Number(entry.timeoutSeconds) || 0 : 0;
      const result = await runOne(work, name, Math.max(timeoutMs, own * 1000));
      results.push(result);
      console.log(`${result.status.toUpperCase().padEnd(7)} ${String(result.seconds).padStart(6)} s  ${name}`);
    }
  }));
  results.sort((a, b) => a.name.localeCompare(b.name));

  const after = snapshot(work);
  const changed = [...after].filter(([file, sig]) => before.get(file) !== sig).map(([file]) => file).sort();
  fs.rmSync(work, {recursive: true, force: true});

  const known = manifest.tests || {};
  const problems = [], notices = [];
  for (const result of results) {
    const expected = known[result.name];
    if (!expected) { problems.push(`${result.name}: not in the manifest (run with --update, then review it)`); continue; }
    // 'slow' scripts take very different times on different machines; their result is shown but not enforced.
    if (expected.expect === 'slow') continue;
    if (expected.expect === 'pass' && result.status !== 'pass') problems.push(`${result.name}: expected to pass, now ${result.status}`);
    if (expected.expect !== 'pass' && result.status === 'pass') {
      (strict ? problems : notices).push(`${result.name}: now passes (manifest says ${expected.expect}: ${expected.category})`);
    }
  }
  if (!only) {
    for (const name of Object.keys(known)) if (!scripts.includes(name)) notices.push(`${name}: in the manifest but the file no longer exists`);
  }

  const count = s => results.filter(r => r.status === s).length;
  console.log(`\n${results.length} scripts: ${count('pass')} pass, ${count('fail')} fail, ${count('timeout')} timeout`);
  if (changed.length) console.log(`Files written by the scripts inside the copy (repository untouched): ${changed.join(', ')}`);
  for (const line of notices) console.log(`notice: ${line}`);
  for (const line of problems) console.log(`PROBLEM: ${line}`);

  if (jsonOut) {
    fs.writeFileSync(jsonOut, JSON.stringify({results: results.map(({text, ...rest}) => ({...rest, category: classify(rest.status, text)})), changed}, null, 2));
  }
  if (update) {
    // With --only the other entries stay as they are.
    const tests = only ? {...known} : {};
    for (const result of results) {
      const old = known[result.name] || {};
      if (old.expect === 'slow') { tests[result.name] = old; continue; }
      tests[result.name] = result.status === 'pass'
        ? {expect: 'pass', ...(old.timeoutSeconds ? {timeoutSeconds: old.timeoutSeconds} : {}), ...(old.timeoutSeconds && old.note ? {note: old.note} : {})}
        : {expect: result.status, category: old.category || classify(result.status, result.text), note: old.note || noteFrom(result.text) || undefined};
    }
    fs.writeFileSync(manifestPath, JSON.stringify({
      about: 'Classification of the historical tools/test_*.cjs scripts. Written by tools/run-legacy-tests.cjs --update; categories were proposed automatically and need review.',
      tests,
    }, null, 2) + '\n');
    console.log(`Manifest written: ${path.relative(process.cwd(), manifestPath)}`);
  }
  process.exit(problems.length ? 1 : 0);
})();
