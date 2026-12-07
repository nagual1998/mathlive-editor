import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const url = process.argv.at(-1);
if (!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url)) {
  console.error('Unexpected local URL:', url);
  process.exit(1);
}

const candidates = [
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
  process.env['ProgramFiles(x86)'] && join(process.env['ProgramFiles(x86)'], 'Google', 'Chrome', 'Application', 'chrome.exe'),
  process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
];
const chrome = candidates.find((path) => path && existsSync(path));

if (!chrome) {
  console.error('Google Chrome was not found. Open this URL in a browser:', url);
  process.exit(1);
}

const child = spawn(chrome, [`--app=${url}`, '--window-size=900,700'], {
  detached: true,
  stdio: 'ignore',
});
child.on('error', (error) => {
  console.error('Could not open Chrome:', error.message);
  process.exitCode = 1;
});
child.unref();
