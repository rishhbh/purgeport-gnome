# Security Policy

## Supported Versions

Security fixes apply to the current release line targeting GNOME Shell 51:

| Version | Supported          |
| :------ | :----------------- |
| 0.1.x   | :white_check_mark: |

## Scope and Considerations

**Purgeport GNOME** runs inside your GNOME Shell user session and invokes the [`purgeport`](https://github.com/rishhbh/purgeport) CLI via `Gio.SubprocessLauncher.spawnv()` to inspect active TCP listeners (`purgeport -j`) and send termination signals (`purgeport -p <pid>` / `purgeport -pf <pid>`).

Key security safeguards:
- **No shell interpolation:** Subprocesses are spawned directly via `spawnv([binary, ...args])` rather than through a shell (`sh -c`), preventing command injection.
- **Strict PID validation:** `killProcessByPid()` validates every PID against `/^[1-9]\d*$/` before spawning `purgeport`.
- **User-level privilege boundary:** The extension runs strictly under your desktop user account and does not elevate privileges (`sudo` / `pkexec`). Privileged processes remain protected by the OS (`EPERM`).
- **Zero third-party JS dependencies:** Only native GNOME Shell / GJS APIs and the installed `purgeport` CLI are used.

## Reporting a Vulnerability

If you discover a security vulnerability in **Purgeport GNOME**, please do **not** open a public issue or pull request.

Instead, report it privately via:
1. **GitHub Security Advisories:** Submit a private report at [https://github.com/rishhbh/purgeport-gnome/security/advisories/new](https://github.com/rishhbh/purgeport-gnome/security/advisories/new).
2. **Direct Contact:** Reach out to the maintainer via [GitHub (@rishhbh)](https://github.com/rishhbh).

Please include:
- A description of the vulnerability and potential impact.
- Steps to reproduce (including GNOME Shell version, `purgeport` CLI version, and session type).
- Any suggested remediation if available.
