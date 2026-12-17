/* extension.js
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 2 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 *
 * SPDX-License-Identifier: GPL-2.0-or-later
 */

import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GObject from 'gi://GObject';
import Pango from 'gi://Pango';
import St from 'gi://St';

import { Extension, gettext as _ } from 'resource:///org/gnome/shell/extensions/extension.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import { killProcessByPid, listListeningPorts } from './purgeportCli.js';

const PurgeportIndicator = GObject.registerClass(
    class PurgeportIndicator extends PanelMenu.Button {
        _init() {
            super._init(0.0, _('Purgeport'));

            this._destroyed = false;
            this._refreshCancellable = null;
            this._actionCancellables = new Set();

            this.add_child(new St.Icon({
                icon_name: 'network-server-symbolic',
                style_class: 'system-status-icon',
            }));

            this._buildMenu();

            this._openChangedId = this.menu.connect('open-state-changed', (_menu, isOpen) => {
                if (isOpen)
                    this._refresh();
            });
        }

        _buildMenu() {
            const headerItem = new PopupMenu.PopupBaseMenuItem({
                reactive: false,
                can_focus: false,
                style_class: 'purgeport-header-item',
            });

            const headerBox = new St.BoxLayout({
                style_class: 'purgeport-header',
                x_expand: true,
                y_align: Clutter.ActorAlign.CENTER,
            });

            const titleLabel = new St.Label({
                text: _('Purgeport'),
                style_class: 'purgeport-title',
                y_align: Clutter.ActorAlign.CENTER,
            });

            this._countLabel = new St.Label({
                text: '',
                style_class: 'purgeport-count-badge',
                y_align: Clutter.ActorAlign.CENTER,
                visible: false,
            });

            const spacer = new St.Widget({ x_expand: true });

            this._refreshBtn = new St.Button({
                style_class: 'purgeport-refresh-btn',
                accessible_name: _('Refresh listening ports'),
                child: new St.Icon({
                    icon_name: 'view-refresh-symbolic',
                    icon_size: 16,
                }),
            });
            this._refreshBtn.connect('clicked', () => this._refresh());

            headerBox.add_child(titleLabel);
            headerBox.add_child(this._countLabel);
            headerBox.add_child(spacer);
            headerBox.add_child(this._refreshBtn);
            headerItem.add_child(headerBox);
            this.menu.addMenuItem(headerItem);

            this._bannerItem = new PopupMenu.PopupBaseMenuItem({
                reactive: false,
                can_focus: false,
                style_class: 'purgeport-banner-item',
            });
            this._bannerItem.visible = false;
            this._bannerLabel = new St.Label({
                text: '',
                style_class: 'purgeport-banner',
                x_expand: true,
            });
            this._bannerLabel.clutter_text.line_wrap = true;
            this._bannerItem.add_child(this._bannerLabel);
            this.menu.addMenuItem(this._bannerItem);

            this.menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());

            const listItem = new PopupMenu.PopupBaseMenuItem({
                reactive: false,
                can_focus: false,
                style_class: 'purgeport-list-item',
            });

            const scrollView = new St.ScrollView({
                style_class: 'purgeport-scroll',
                hscrollbar_policy: St.PolicyType.NEVER,
                vscrollbar_policy: St.PolicyType.AUTOMATIC,
                overlay_scrollbars: true,
                x_expand: true,
            });

            this._listBox = new St.BoxLayout({
                orientation: Clutter.Orientation.VERTICAL,
                style_class: 'purgeport-list',
                x_expand: true,
            });
            scrollView.add_child(this._listBox);
            listItem.add_child(scrollView);
            this.menu.addMenuItem(listItem);

            this._setEmptyState(_('Open menu to scan listening ports.'));
        }

        _setBanner(text, isError = false) {
            if (!text) {
                this._bannerItem.visible = false;
                this._bannerLabel.text = '';
                return;
            }

            this._bannerLabel.text = text;
            this._bannerLabel.style_class = isError
                ? 'purgeport-banner purgeport-banner-error'
                : 'purgeport-banner purgeport-banner-info';
            this._bannerItem.visible = true;
        }

        _setEmptyState(message, isError = false) {
            this._listBox.destroy_all_children();
            const label = new St.Label({
                text: message,
                style_class: isError
                    ? 'purgeport-state-label purgeport-state-error'
                    : 'purgeport-state-label',
                x_expand: true,
            });
            label.clutter_text.line_wrap = true;
            this._listBox.add_child(label);
        }

        _updateCount(count) {
            if (count === null) {
                this._countLabel.visible = false;
                return;
            }
            this._countLabel.text = `${count}`;
            this._countLabel.visible = true;
        }

        _createActionButton(label, styleClass, accessibleName, onClick) {
            const btn = new St.Button({
                label,
                style_class: `purgeport-btn ${styleClass}`,
                accessible_name: accessibleName,
                can_focus: true,
            });
            btn.connect('clicked', onClick);
            return btn;
        }

        _createEntryRow(entry) {
            const row = new St.BoxLayout({
                style_class: 'purgeport-row',
                x_expand: true,
            });

            const infoBox = new St.BoxLayout({
                orientation: Clutter.Orientation.VERTICAL,
                style_class: 'purgeport-info',
                x_expand: true,
                y_align: Clutter.ActorAlign.CENTER,
            });

            const metaRow = new St.BoxLayout({
                style_class: 'purgeport-meta-row',
                x_expand: true,
            });

            const portBadge = new St.Label({
                text: `:${entry.port}`,
                style_class: 'purgeport-port-badge',
                y_align: Clutter.ActorAlign.CENTER,
            });

            const commandLabel = new St.Label({
                text: entry.command || _('unknown'),
                style_class: 'purgeport-command',
                y_align: Clutter.ActorAlign.CENTER,
            });
            commandLabel.clutter_text.ellipsize = Pango.EllipsizeMode.END;

            const pidUserText = entry.user
                ? `PID ${entry.pid} · ${entry.user}`
                : `PID ${entry.pid}`;
            const pidLabel = new St.Label({
                text: pidUserText,
                style_class: 'purgeport-pid-user',
                y_align: Clutter.ActorAlign.CENTER,
                x_expand: true,
            });
            pidLabel.clutter_text.ellipsize = Pango.EllipsizeMode.END;

            metaRow.add_child(portBadge);
            metaRow.add_child(commandLabel);
            metaRow.add_child(pidLabel);
            infoBox.add_child(metaRow);

            const detailText = entry.args || entry.process;
            if (detailText) {
                const detailLabel = new St.Label({
                    text: detailText,
                    style_class: 'purgeport-detail',
                    x_expand: true,
                });
                detailLabel.clutter_text.ellipsize = Pango.EllipsizeMode.END;
                infoBox.add_child(detailLabel);
            }

            const actionsBox = new St.BoxLayout({
                style_class: 'purgeport-actions',
                y_align: Clutter.ActorAlign.CENTER,
            });

            let termBtn;
            let killBtn;

            termBtn = this._createActionButton(
                _('Kill'),
                'purgeport-btn-term',
                `${_('Terminate PID')} ${entry.pid} (SIGTERM)`,
                () => this._terminateEntry(entry, false, termBtn, killBtn)
            );

            killBtn = this._createActionButton(
                _('SIGKILL'),
                'purgeport-btn-kill',
                `${_('Force kill PID')} ${entry.pid} (SIGKILL)`,
                () => this._terminateEntry(entry, true, termBtn, killBtn)
            );

            actionsBox.add_child(termBtn);
            actionsBox.add_child(killBtn);

            row.add_child(infoBox);
            row.add_child(actionsBox);
            return row;
        }

        _renderEntries(entries) {
            this._updateCount(entries.length);

            if (entries.length === 0) {
                this._setEmptyState(_('No active listening ports found.'));
                return;
            }

            this._listBox.destroy_all_children();
            for (const entry of entries)
                this._listBox.add_child(this._createEntryRow(entry));
        }

        async _refresh({ clearBanner = true } = {}) {
            if (this._destroyed)
                return;

            this._refreshCancellable?.cancel();
            const cancellable = new Gio.Cancellable();
            this._refreshCancellable = cancellable;

            if (clearBanner)
                this._setBanner('');

            this._refreshBtn.reactive = false;
            this._refreshBtn.add_style_class_name('purgeport-refresh-busy');

            if (this._listBox.get_n_children() === 0)
                this._setEmptyState(_('Scanning listening ports…'));

            try {
                const entries = await listListeningPorts(cancellable);
                if (this._destroyed || cancellable.is_cancelled())
                    return;

                this._renderEntries(entries);
            } catch (error) {
                if (this._destroyed || error.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                    return;

                this._updateCount(null);
                this._setEmptyState(error.message || _('Failed to scan ports.'), true);
            } finally {
                if (!this._destroyed && this._refreshCancellable === cancellable) {
                    this._refreshBtn.reactive = true;
                    this._refreshBtn.remove_style_class_name('purgeport-refresh-busy');
                    this._refreshCancellable = null;
                }
            }
        }

        async _terminateEntry(entry, force, termBtn, killBtn) {
            if (this._destroyed)
                return;

            const cancellable = new Gio.Cancellable();
            this._actionCancellables.add(cancellable);

            let disposed = false;
            const destroyId = termBtn.connect('destroy', () => {
                disposed = true;
            });

            termBtn.reactive = false;
            killBtn.reactive = false;
            termBtn.add_style_class_name('purgeport-btn-busy');
            killBtn.add_style_class_name('purgeport-btn-busy');

            try {
                const { ok, message } = await killProcessByPid(entry.pid, { force }, cancellable);
                if (this._destroyed || cancellable.is_cancelled())
                    return;

                if (ok) {
                    const sigName = force ? 'SIGKILL' : 'SIGTERM';
                    this._setBanner(
                        `${_('Sent')} ${sigName} ${_('to PID')} ${entry.pid} (${_('port')} ${entry.port}).`,
                        false
                    );
                    await this._refresh({ clearBanner: false });
                } else {
                    const reason = message || `${_('Failed to terminate PID')} ${entry.pid}.`;
                    this._setBanner(reason, true);
                    Main.notifyError(_('Purgeport'), reason);
                }
            } catch (error) {
                if (this._destroyed || error.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED))
                    return;

                const reason = error.message || `${_('Failed to terminate PID')} ${entry.pid}.`;
                this._setBanner(reason, true);
            } finally {
                this._actionCancellables.delete(cancellable);
                if (!this._destroyed && !disposed) {
                    termBtn.disconnect(destroyId);
                    termBtn.reactive = true;
                    killBtn.reactive = true;
                    termBtn.remove_style_class_name('purgeport-btn-busy');
                    killBtn.remove_style_class_name('purgeport-btn-busy');
                }
            }
        }

        destroy() {
            this._destroyed = true;

            this._refreshCancellable?.cancel();
            this._refreshCancellable = null;

            for (const cancellable of this._actionCancellables)
                cancellable.cancel();
            this._actionCancellables.clear();

            if (this._openChangedId) {
                this.menu.disconnect(this._openChangedId);
                this._openChangedId = 0;
            }

            super.destroy();
        }
    });

export default class PurgeportExtension extends Extension {
    enable() {
        this._indicator = new PurgeportIndicator();
        Main.panel.addToStatusArea(this.uuid, this._indicator);
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
    }
}
