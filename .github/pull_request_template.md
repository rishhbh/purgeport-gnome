## Description

Briefly describe the purpose of this pull request. What problem does it solve, or what feature does it introduce?

## Related Issue

Closes #(issue number) or Related to #(issue number)

## Type of Change

- [ ] Bug fix (non-breaking change which fixes an issue)
- [ ] New feature (non-breaking change which adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] UI / styling update
- [ ] Documentation update
- [ ] Refactor or code cleanup

## How Has This Been Tested?

- [ ] Tested in nested GNOME Shell 51 (`make devkit`)
- [ ] Tested in Wayland desktop session
- [ ] Verified extension bundle contents (`make pack && unzip -l purgeport@rishhbh.shell-extension.zip`)
- [ ] Ran syntax & JSON checks (`for f in extension.js src/*.js; do node --check "$f"; done`, `python3 -m json.tool metadata.json`)

Notes / GNOME Shell logs (`journalctl -f -o cat /usr/bin/gnome-shell`):
```text
# Paste relevant verification output here
```

## Checklist

- [ ] My code follows `.editorconfig` and GNOME Shell 51 GJS conventions.
- [ ] All in-flight `Gio.Subprocess` calls and signals are cleaned up on `destroy()` / `disable()`.
- [ ] Any new local `.js` modules are included in `Makefile`'s `pack` target (`--extra-source=...`).
- [ ] I have updated `README.md` / `CHANGELOG.md` if applicable.
- [ ] My commit messages follow the Conventional Commits format (`feat:`, `fix:`, `docs:`, etc.).
