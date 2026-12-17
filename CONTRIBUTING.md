# Contributing to Purgeport GNOME

Thank you for your interest in contributing to **Purgeport GNOME**! We welcome community contributions, bug reports, UI refinements, and documentation improvements.

Please review these guidelines before getting started.

---

## Core Project Principles

1. **Zero External Runtime Dependencies:**
   This extension relies solely on native GNOME Shell 51 / GJS APIs (`Clutter`, `Gio`, `GLib`, `GObject`, `Pango`, `St`) and the [`purgeport`](https://github.com/rishhbh/purgeport) CLI (`>= 1.5.0`). Do not introduce third-party runtime packages.
2. **GNOME Shell 51 Compatibility:**
   Use modern GNOME Shell ESM imports (`resource:///org/gnome/shell/...`) and `St-51` / `Clutter` APIs:
   - Use `orientation: Clutter.Orientation.VERTICAL` on `St.BoxLayout` (not `vertical: true`).
   - Use `scrollView.add_child(...)` and `St.PolicyType` on `St.ScrollView` (not `add_actor()`).
   - Do not pass unsupported properties (such as `visible`) into `PopupMenu.PopupBaseMenuItem` constructor options.
3. **Clean Lifecycle & Async Safety:**
   - Cancel all in-flight `Gio.Subprocess` operations via `Gio.Cancellable` in `destroy()` / `disable()`.
   - Disconnect signal handlers and guard async callbacks against destroyed actors.
4. **Explicit Signal Separation:**
   Keep **Kill** (`SIGTERM`, `purgeport -p <pid>`) and **SIGKILL** (`purgeport -pf <pid>`) clearly separated and styled distinctly in the UI.

---

## Codebase Map

```text
purgeport@rishhbh/
├── .github/
│   ├── pull_request_template.md  # Standard PR checklist
│   └── workflows/ci.yml          # Automated syntax, metadata, and GJS CLI checks
├── assets/                       # Screenshots, banners, and media
├── icons/                        # Custom panel symbolic SVG icons
├── .editorconfig                 # Formatting rules (4-space JS, 2-space JSON/YAML, tabs for Makefile)
├── .gitignore                    # Ignores extension zip bundles and build artifacts
├── CHANGELOG.md                  # Release history
├── CONTRIBUTING.md               # Contributor guidelines (this file)
├── LICENSE                       # GPL-2.0-or-later license
├── Makefile                      # Pack, install, symlink, enable/disable, and devkit targets
├── README.md                     # Overview, installation, and usage docs
├── SECURITY.md                   # Security scope and vulnerability reporting
├── src/
│   ├── cli.js                    # Async Gio.Subprocess wrapper for purgeport -j, -p, -pf
│   ├── indicator.js              # Panel indicator, popup menu orchestration, and cleanup
│   └── ui.js                     # Stateless UI builders (port rows, missing-CLI card)
├── extension.js                  # Thin GNOME Shell extension entrypoint (enable/disable)
├── metadata.json                 # GNOME Shell extension manifest
└── stylesheet.css                # GNOME Shell panel menu styling
```

---

## Getting Started

### Prerequisites

- **GNOME Shell 51** (with `gnome-extensions` and `gjs`)
- **[purgeport CLI](https://github.com/rishhbh/purgeport)** `v1.5.0+` (`npm install -g purgeport`)
- **Node.js** (for `node --check` syntax validation and running `purgeport`)
- **Git** and **Make**

### Local Setup

1. Fork the repository on GitHub: [https://github.com/rishhbh/purgeport-gnome](https://github.com/rishhbh/purgeport-gnome)
2. Clone your fork locally:
   ```bash
   git clone https://github.com/<your-username>/purgeport-gnome.git
   cd purgeport-gnome
   ```
3. Link the repository to your local GNOME Shell extensions directory:
   ```bash
   make symlink
   make enable
   ```
4. Launch a nested GNOME Shell 51 session to test your changes safely:
   ```bash
   make devkit
   ```
5. Stream GNOME Shell logs in another terminal:
   ```bash
   journalctl -f -o cat /usr/bin/gnome-shell
   ```

> [!IMPORTANT]
> If you add a new `.js` file that `extension.js` imports, remember to include it via `--extra-source=...` in `Makefile`'s `pack` target and verify the archive contents with `make pack && unzip -l purgeport@rishhbh.shell-extension.zip`.

---

## Verification Checks

Before opening a pull request, run:

```bash
node --check extension.js
node --check src/cli.js
node --check src/indicator.js
node --check src/ui.js
python3 -m json.tool metadata.json >/dev/null
make pack && unzip -l purgeport@rishhbh.shell-extension.zip && make clean
```

---

## Coding Standards

- **Formatting:** Follow `.editorconfig` (4 spaces for JavaScript/CSS, 2 spaces for JSON/YAML, tabs for `Makefile`, LF line endings, semicolons).
- **Imports:** Use explicit `.js` extensions for local ES module imports (e.g., `import { listListeningPorts } from './cli.js';`).
- **Error Handling:** Surface `purgeport` errors cleanly in the menu banner and `Main.notifyError`, and ignore `Gio.IOErrorEnum.CANCELLED` when operations are superseded or cancelled on `disable()`.

---

## Commit Message Conventions

We follow [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` A new feature (e.g., `feat: add search filter to listening port list`)
- `fix:` A bug fix (e.g., `fix: avoid touching disposed action buttons after refresh`)
- `docs:` Documentation updates
- `refactor:` Code restructuring without changing user-facing behavior
- `style:` CSS or code formatting changes
- `chore:` Build, CI, or metadata maintenance

---

## Pull Request Guidelines

1. Branch from `main` (e.g., `git checkout -b fix/my-fix`).
2. Keep pull requests focused on a single change.
3. Test locally using `make devkit` and verify `make pack` includes all required source files.
4. Fill out the [Pull Request Template](.github/pull_request_template.md) and ensure CI passes.
