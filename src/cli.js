import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

Gio._promisify(
    Gio.Subprocess.prototype,
    'communicate_utf8_async',
    'communicate_utf8_finish'
);

const VALID_PID_RE = /^[1-9]\d*$/;
export const INSTALL_COMMAND = 'npm install -g purgeport';

/**
 * Error thrown when the `purgeport` CLI executable cannot be located.
 */
export class PurgeportNotFoundError extends Error {
    constructor() {
        super(`purgeport CLI not found. Install it with: ${INSTALL_COMMAND}`);
        this.name = 'PurgeportNotFoundError';
        this.code = 'PURGEPORT_NOT_FOUND';
    }
}

/**
 * Locate the `purgeport` executable in PATH or common user/global bin paths.
 *
 * @returns {string|null} Absolute path to `purgeport`, or `null` if not found.
 */
export function resolvePurgeportBinary() {
    const inPath = GLib.find_program_in_path('purgeport');
    if (inPath)
        return inPath;

    const home = GLib.get_home_dir();
    const candidates = [
        `${home}/.npm-global/bin/purgeport`,
        `${home}/.local/bin/purgeport`,
        `${home}/.volta/bin/purgeport`,
        `${home}/.fnm/aliases/default/bin/purgeport`,
        '/usr/local/bin/purgeport',
        '/usr/bin/purgeport',
    ];

    for (const candidate of candidates) {
        if (GLib.file_test(candidate, GLib.FileTest.IS_EXECUTABLE))
            return candidate;
    }

    return null;
}

/**
 * Build a subprocess launcher whose PATH includes the CLI's bin directory
 * so `#!/usr/bin/env node` resolves cleanly inside GNOME Shell.
 *
 * @param {string} binaryPath
 * @returns {Gio.SubprocessLauncher}
 */
function createLauncher(binaryPath) {
    const launcher = new Gio.SubprocessLauncher({
        flags: Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE,
    });

    const binDir = GLib.path_get_dirname(binaryPath);
    const currentPath = GLib.getenv('PATH') || '';
    const parts = currentPath ? currentPath.split(':') : [];
    const extraDirs = [binDir, '/usr/local/bin', '/usr/bin', '/bin'];

    for (const dir of extraDirs.reverse()) {
        if (dir && !parts.includes(dir))
            parts.unshift(dir);
    }

    launcher.setenv('PATH', parts.join(':'), true);
    launcher.setenv('NO_COLOR', '1', true);
    return launcher;
}

/**
 * Execute `purgeport` with the given arguments asynchronously.
 *
 * @param {string[]} args
 * @param {Gio.Cancellable|null} [cancellable=null]
 * @returns {Promise<{ok: boolean, exitStatus: number, stdout: string, stderr: string}>}
 */
async function runPurgeport(args, cancellable = null) {
    const binary = resolvePurgeportBinary();
    if (!binary)
        throw new PurgeportNotFoundError();

    const launcher = createLauncher(binary);
    const proc = launcher.spawnv([binary, ...args]);
    const [stdout, stderr] = await proc.communicate_utf8_async(null, cancellable);

    return {
        ok: proc.get_successful(),
        exitStatus: proc.get_exit_status(),
        stdout: stdout ?? '',
        stderr: stderr ?? '',
    };
}

/**
 * Query all active listening TCP processes via `purgeport -j`.
 *
 * @param {Gio.Cancellable|null} [cancellable=null]
 * @returns {Promise<Array<{pid: string, port: string, user: string, command: string, args: string, process: string}>>}
 */
export async function listListeningPorts(cancellable = null) {
    const res = await runPurgeport(['-j'], cancellable);
    if (!res.ok) {
        const detail = res.stderr.trim() || res.stdout.trim();
        throw new Error(detail || `purgeport -j exited with status ${res.exitStatus}`);
    }

    const raw = res.stdout.trim();
    if (!raw)
        return [];

    let parsed;
    try {
        parsed = JSON.parse(raw);
    } catch (error) {
        throw new Error(`Invalid JSON from purgeport -j: ${error.message}`);
    }

    if (!Array.isArray(parsed))
        throw new Error('Unexpected output from purgeport -j (expected JSON array).');

    return parsed
        .map(item => ({
            pid: String(item.pid ?? ''),
            port: String(item.port ?? ''),
            user: String(item.user ?? ''),
            command: String(item.command ?? ''),
            args: String(item.args ?? ''),
            process: item.process ? String(item.process) : '',
        }))
        .filter(item => item.pid && item.port)
        .sort((a, b) => {
            const portDiff = Number(a.port) - Number(b.port);
            return portDiff !== 0 ? portDiff : Number(a.pid) - Number(b.pid);
        });
}

/**
 * Terminate a process by PID via `purgeport -p <pid>` or `purgeport -pf <pid>`.
 *
 * @param {string|number} pid
 * @param {{force?: boolean}} [options={}]
 * @param {Gio.Cancellable|null} [cancellable=null]
 * @returns {Promise<{ok: boolean, message: string}>}
 */
export async function killProcessByPid(pid, { force = false } = {}, cancellable = null) {
    const pidStr = String(pid).trim();
    if (!VALID_PID_RE.test(pidStr))
        return { ok: false, message: `Invalid PID: ${pidStr}` };

    const flag = force ? '-pf' : '-p';
    const res = await runPurgeport([flag, pidStr], cancellable);
    const message = (res.stderr || res.stdout).trim();

    return {
        ok: res.ok,
        message,
    };
}
