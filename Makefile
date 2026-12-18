UUID = purgeport@rishhbh
BUNDLE = $(UUID).shell-extension.zip
EXT_DIR = $(HOME)/.local/share/gnome-shell/extensions/$(UUID)

.PHONY: all pack install symlink uninstall enable disable devkit clean

all: pack

pack:
	gnome-extensions pack . --force --out-dir=. --extra-source=src --extra-source=icons

install: pack
	@if [ -L "$(EXT_DIR)" ]; then rm -f "$(EXT_DIR)"; fi
	gnome-extensions install --force $(BUNDLE)

symlink:
	@if [ -d "$(EXT_DIR)" ] && [ ! -L "$(EXT_DIR)" ]; then \
		echo "Error: $(EXT_DIR) is an installed directory. Run 'make uninstall' before 'make symlink'." >&2; \
		exit 1; \
	fi
	mkdir -p $(dir $(EXT_DIR))
	ln -sfn $(CURDIR) $(EXT_DIR)

uninstall:
	@if [ -L "$(EXT_DIR)" ]; then \
		rm -f "$(EXT_DIR)"; \
	else \
		gnome-extensions uninstall $(UUID); \
	fi

enable:
	gnome-extensions enable $(UUID)

disable:
	gnome-extensions disable $(UUID)

devkit:
	dbus-run-session -- gnome-shell --devkit

clean:
	rm -f $(BUNDLE)
