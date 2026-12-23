// device.mjs: read-only headset facts for a run: VrApi log lines, clock offset, process names, battery.
// VRPERF_ADB is the adb command for the claimed headset, set by device.sh, for example
// "ssh glitch adb -s 2G0YC1ZG2Q0362". quest-device has no log or battery-temperature command
// (only `capture`, which also records video and would load the GPU), so these are plain adb reads.
// When the parent is a Windows machine (VRPERF_ADB_SSH=<host>), each read goes over ssh as one
// encoded PowerShell command, the same way quest-device does it, so quoting survives cmd.exe.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);

/** The remote command line for a Windows adb host. */
export function windowsCommand(words) {
  const script = '& ' + words.map((w, i) => i ? `'${w.replace(/'/g, "''")}'` : w).join(' ') + '; exit $LASTEXITCODE';
  return 'powershell -NoProfile -NonInteractive -EncodedCommand ' + Buffer.from(script, 'utf16le').toString('base64');
}

export function device(command = process.env.VRPERF_ADB, windowsHost = process.env.VRPERF_ADB_SSH) {
  const words = (command ?? '').split(/\s+/).filter(Boolean);
  const adb = async (...args) => {
    const [file, argv] = windowsHost ? ['ssh', ['-o', 'BatchMode=yes', windowsHost, windowsCommand([...words, ...args])]] : [words[0], [...words.slice(1), ...args]];
    return (await run(file, argv, { timeout: 30000, maxBuffer: 32 << 20 })).stdout.replace(/\r\n/g, '\n');
  };
  const safe = async (fn) => { if (!words.length) return null; try { return await fn(); } catch (e) { return { error: String(e.message ?? e).slice(0, 300) }; } };
  return {
    present: words.length > 0,
    /** Headset clock minus this machine's clock, seconds. */
    clock: () => safe(async () => {
      const a = Date.now() / 1000, out = await adb('shell', 'date', '+%s.%N'), b = Date.now() / 1000;
      const t = parseFloat(out.trim());
      if (!Number.isFinite(t)) throw Error('unreadable device date: ' + out.trim());
      return { offsetSeconds: +(t - (a + b) / 2).toFixed(3), roundTripSeconds: +(b - a).toFixed(3) };
    }),
    battery: () => safe(async () => {
      const out = await adb('shell', 'dumpsys', 'battery'), get = (k) => Number(new RegExp(`^\\s*${k}: (\\d+)`, 'm').exec(out)?.[1] ?? NaN);
      return { level: get('level'), temperatureC: get('temperature') / 10 };
    }),
    vrapi: () => safe(() => adb('logcat', '-d', '-v', 'epoch', '-s', 'VrApi:V')),
    processes: () => safe(async () => {
      const out = await adb('shell', 'ps', '-A', '-o', "'PID,NAME'");
      return Object.fromEntries(out.split('\n').map((l) => l.trim().split(/\s+/)).filter((w) => /^\d+$/.test(w[0]) && w[1]).map((w) => [Number(w[0]), w[1]]));
    }),
  };
}
