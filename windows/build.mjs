// Builds build/windows/Selvage and a zip of it, for 64-bit Windows 10 and 11. Needs Node 22.12 or newer; run `npm ci` here first.
// --test makes build/windows-test instead: the same program around a development build that windows/test/tour.mjs can steer.
import { packager } from '@electron/packager';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = import.meta.dirname, root = path.dirname(here), test = process.argv.includes('--test');
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'))), { electron } = JSON.parse(fs.readFileSync(path.join(here, 'package.json')));
const out = path.join(root, 'build', test ? 'windows-test' : 'windows'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'selvage-')), stage = path.join(tmp, 'app');
const run = (cmd, args, options) => { const r = spawnSync(cmd, args, { stdio: 'inherit', ...options }); if (r.status !== 0) throw new Error(`${cmd} failed: ${r.error ?? r.status}`); };

run(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', path.join(stage, 'game'), '--emptyOutDir', '--logLevel', 'warn', ...(test ? ['--mode', 'development'] : [])],
  { cwd: root, env: { ...process.env, NODE_ENV: test ? 'development' : 'production' } });
for (const file of ['main.cjs', 'preload.cjs']) fs.copyFileSync(path.join(here, file), path.join(stage, file));
fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({ name: 'selvage', productName: test ? 'SelvageTest' : 'Selvage', version, main: 'main.cjs' }));
if (test) {
  fs.cpSync(path.join(root, 'src/sim'), path.join(stage, 'game/sim'), { recursive: true });
  fs.copyFileSync(path.join(root, 'src/story.js'), path.join(stage, 'game/story.js'));
  fs.writeFileSync(path.join(stage, 'game/bot.js'), fs.readFileSync(path.join(root, 'tools/bot.js'), 'utf8')
    .replace("'node:url'", "'data:text/javascript,export const pathToFileURL=()=>({})'")
    .replace("'node:perf_hooks'", "'data:text/javascript,export const performance=globalThis.performance'")
    .replaceAll("'../src/", "'./").replaceAll('process.argv[1]', "''").replaceAll('import.meta.url ===', 'false &&'));
}

const [made] = await packager({
  dir: stage, out: tmp, name: 'Selvage', platform: 'win32', arch: 'x64', electronVersion: electron, asar: true, prune: false,
  icon: path.join(here, 'icon.ico'), appVersion: version, appCopyright: 'Selvage',
  win32metadata: { CompanyName: 'Selvage', ProductName: 'Selvage', FileDescription: 'Selvage', InternalName: 'Selvage', OriginalFilename: 'Selvage.exe' },
});
// The game speaks English only, so the browser engine's other languages can go.
for (const file of fs.readdirSync(path.join(made, 'locales'))) if (file !== 'en-US.pak') fs.rmSync(path.join(made, 'locales', file));

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(made, path.join(out, 'Selvage'), { recursive: true });
if (!test) {
  // Windows and macOS both ship a tar that writes zips; Git's, often first on the path, does not.
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32/tar.exe') : '/usr/bin/tar';
  run(tar, ['-a', '-cf', 'Selvage-Windows.zip', 'Selvage'], { cwd: out });
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Built ${path.relative(root, out)} (${version})`);
