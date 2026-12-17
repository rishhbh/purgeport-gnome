# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-17

### Added
- **GNOME Shell 51 Extension Scaffold:** Added `metadata.json` (`purgeport@rishhbh`, `shell-version: ["51"]`, `version-name: "0.1.0"`), `GPL-2.0-or-later` `LICENSE`, `.gitignore`, and `Makefile` with `pack`, `install`, `symlink`, `uninstall`, `enable`, `disable`, `devkit`, and `clean` targets.
- **Purgeport CLI Integration (`src/cli.js`):** Added asynchronous `Gio.Subprocess` wrapper resolving `purgeport` across `PATH` and common Node bin directories, parsing `purgeport -j` output, validating PIDs, and invoking `purgeport -p <pid>` (`SIGTERM`) and `purgeport -pf <pid>` (`SIGKILL`).
- **Panel Indicator & Menu UI (`extension.js`, `src/indicator.js`, `src/ui.js`, `stylesheet.css`):** Added top-bar indicator, auto-refresh on menu open, manual refresh button, active port count badge, scrollable port/process cards, missing-CLI setup card with clipboard copy, inline status/error banners, desktop error notifications, and separate **Kill** (`SIGTERM`) and **SIGKILL** buttons per entry.
- **Documentation & Repository Tooling:** Added `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `.editorconfig`, `assets/`, PR template, and GitHub Actions CI workflow.
