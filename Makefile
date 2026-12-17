UUID = purgeport@rishhbh
BUNDLE = $(UUID).shell-extension.zip
EXT_DIR = $(HOME)/.local/share/gnome-shell/extensions/$(UUID)

.PHONY: all pack install symlink uninstall enable disable devkit clean

all: pack

pack:
	gnome-extensions pack . --force --out-dir=.

install: pack
	gnome-extensions install --force $(BUNDLE)

symlink:
	mkdir -p $(dir $(EXT_DIR))
	ln -sfn $(CURDIR) $(EXT_DIR)

uninstall:
	gnome-extensions uninstall $(UUID)

enable:
	gnome-extensions enable $(UUID)

disable:
	gnome-extensions disable $(UUID)

devkit:
	dbus-run-session -- gnome-shell --devkit

clean:
	rm -f $(BUNDLE)
