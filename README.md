# Purgeport GNOME

A GNOME Shell extension for monitoring active listening ports, identifying the processes using them, and terminating processes directly from your desktop.

[![License: GPL-2.0-or-later](https://img.shields.io/badge/License-GPL--2.0--or--later-blue.svg)](LICENSE)
[![GNOME Shell](https://img.shields.io/badge/GNOME%20Shell-51-4A86CF.svg)](https://extensions.gnome.org/)
[![CI](https://github.com/rishhbh/purgeport-gnome/actions/workflows/ci.yml/badge.svg)](https://github.com/rishhbh/purgeport-gnome/actions/workflows/ci.yml)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

> [!IMPORTANT]
> **Requires [`purgeport`](https://github.com/rishhbh/purgeport) CLI `v1.5.0+`** installed (`npm install -g purgeport`) along with `lsof` and `ps`. This extension relies on `purgeport -j`, `-p`, and `-pf` to inspect and terminate listening processes.

<p align="center">
  <img src="https://raw.githubusercontent.com/rishhbh/purgeport-gnome/main/assets/screenshot.png" alt="purgeport-gnome" />
</p>

---

## Features

- **Live Port Monitoring:** Scans active listening TCP ports via `purgeport -j` whenever you open the panel menu, plus a manual **Refresh** button.
- **Process Details at a Glance:** Displays each listener's port badge (`:3000`), command name, PID, owning user, and command arguments / executable path inside a scrollable list.
- **Two Termination Actions per Row:**
  - **Kill** (`SIGTERM`): Runs `purgeport -p <pid>` for graceful shutdown.
  - **SIGKILL** (`SIGKILL`): Runs `purgeport -pf <pid>` for immediate forced termination.
- **Automatic Refresh & Feedback:** Immediately re-scans listening ports after termination and shows inline status/error banners (plus desktop error notifications via `Main.notifyError` on failure).
- **Resilient CLI Lookup:** Resolves `purgeport` from `PATH` as well as common user/global Node bin directories (`~/.npm-global/bin`, `~/.local/bin`, `~/.volta/bin`, `~/.fnm/aliases/default/bin`, `/usr/local/bin`, `/usr/bin`) when GNOME Shell starts with a minimal session `PATH`.
- **Clean Lifecycle Management:** Cancels in-flight subprocesses with `Gio.Cancellable` on refresh or extension disable.

---

## Prerequisites

- **GNOME Shell:** `51`
- **[purgeport CLI](https://github.com/rishhbh/purgeport):** `v1.5.0` or higher (required for `-j` JSON output and `-p` / `-pf` direct PID termination)
- **Linux tools:** `lsof` and `ps` (used by `purgeport` under the hood)

Install the `purgeport` CLI globally if you haven't already:

```bash
npm install -g purgeport
```

Verify it works:

```bash
purgeport --version
purgeport -j
```

---

## Installation

### From Source (Pack & Install)

```bash
git clone https://github.com/rishhbh/purgeport-gnome.git
cd purgeport-gnome
make install
```

### Development Symlink

```bash
git clone https://github.com/rishhbh/purgeport-gnome.git
cd purgeport-gnome
make symlink
```

> [!NOTE]
> `make install` and `make uninstall` safely unlink `$(EXT_DIR)` if it is a symlink so your repository is never wiped. Avoid running `gnome-extensions uninstall purgeport@rishhbh` directly or uninstalling from Extension Manager while symlinked—always use `make uninstall` first. If you previously ran `make install` and want to switch to `make symlink`, run `make uninstall && make symlink`.

### Enabling the Extension

On a **Wayland** session, log out and log back in once after installing or symlinking so GNOME Shell discovers `purgeport@rishhbh`, then enable it:

```bash
make enable
```

Or enable **Purgeport** in the **GNOME Extensions** app.

---

## Running & Testing in a Nested Shell

You can test the extension in an isolated nested GNOME Shell 51 window without logging out of your main session:

```bash
make symlink
make enable
make devkit
```

This runs `dbus-run-session -- gnome-shell --devkit`.

To stream GNOME Shell logs while testing:

```bash
journalctl -f -o cat /usr/bin/gnome-shell
```

---

## Makefile Targets

| Target | Command | Description |
| :--- | :--- | :--- |
| `make pack` | `gnome-extensions pack . --force --out-dir=. --extra-source=src --extra-source=icons` | Builds `purgeport@rishhbh.shell-extension.zip` |
| `make install` | `make pack` + `gnome-extensions install --force` | Unlinks any dev symlink, packs, and installs the bundle |
| `make symlink` | `ln -sfn $(CURDIR) ~/.local/share/gnome-shell/extensions/purgeport@rishhbh` | Links the repo for local development |
| `make uninstall` | `gnome-extensions uninstall purgeport@rishhbh` | Uninstalls the extension |
| `make enable` | `gnome-extensions enable purgeport@rishhbh` | Enables the extension |
| `make disable` | `gnome-extensions disable purgeport@rishhbh` | Disables the extension |
| `make devkit` | `dbus-run-session -- gnome-shell --devkit` | Launches a nested GNOME Shell 51 session |
| `make clean` | `rm -f purgeport@rishhbh.shell-extension.zip` | Removes generated extension bundles |

---

## How It Works

1. **[`extension.js`](extension.js)** checks for `purgeport` on `enable()` and adds **[`PurgeportIndicator`](src/indicator.js)** (a `PanelMenu.Button` with `network-server-symbolic`) to the GNOME Shell top bar.
2. Opening the menu (or clicking the refresh button) calls `listListeningPorts()` in **[`src/cli.js`](src/cli.js)**, which spawns `purgeport -j` asynchronously via `Gio.Subprocess`, parses the JSON array, and sorts entries by port and PID.
3. **[`src/ui.js`](src/ui.js)** renders each entry as a card with two action buttons (or a setup card with **Copy Command** / **Retry** if `purgeport` is missing):
   - **Kill** calls `killProcessByPid(pid, { force: false })` → `purgeport -p <pid>` (`SIGTERM`).
   - **SIGKILL** calls `killProcessByPid(pid, { force: true })` → `purgeport -pf <pid>` (`SIGKILL`).
4. On success, an inline status banner confirms the signal sent and the port list refreshes immediately.

---

## Permissions

The extension runs with your normal GNOME Shell user privileges. Processes owned by `root` or another user (such as system services bound to ports `80` or `443`) cannot be terminated from the desktop extension and will show `Permission denied.` (`EPERM`). To terminate privileged listeners, use the CLI with `sudo`:

```bash
sudo purgeport <port>
```

---

## Project Structure

```text
purgeport@rishhbh/
├── .github/
│   ├── pull_request_template.md
│   └── workflows/ci.yml
├── assets/
│   ├── README.md
│   └── screenshot.png
├── icons/
│   └── purgeport-symbolic.svg
├── .editorconfig
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
├── Makefile
├── README.md
├── SECURITY.md
├── src/
│   ├── cli.js                    # Async Gio.Subprocess wrapper for purgeport -j, -p, -pf
│   ├── indicator.js              # PurgeportIndicator panel button and refresh/kill orchestration
│   └── ui.js                     # Stateless UI builders (port rows, missing-CLI card)
├── extension.js
├── metadata.json
└── stylesheet.css
```

---

## Contributing

Contributions, issues, and feature requests are welcome!
Please review the [Contributing Guide](CONTRIBUTING.md) before opening a pull request.

## Security

If you discover a security issue, please review our [Security Policy](SECURITY.md) for responsible disclosure instructions.

## License

GPL-2.0-or-later — see [LICENSE](LICENSE) for details.

## Author

Created by [Rishabh Sharma](https://github.com/rishhbh).
