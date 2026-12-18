import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';
import St from 'gi://St';

import { gettext as _ } from 'resource:///org/gnome/shell/extensions/extension.js';

import { INSTALL_COMMAND } from './cli.js';

const HAS_BOX_ORIENTATION = 'orientation' in St.BoxLayout.prototype;

/**
 * Create a vertical St.BoxLayout compatible with GNOME Shell 46-51.
 * GNOME 46-47 use `vertical: true`; GNOME 48+ use `orientation: Clutter.Orientation.VERTICAL`
 * (`vertical` was deprecated in 48 and removed in 51).
 *
 * @param {object} [props={}]
 * @returns {St.BoxLayout}
 */
export function createVerticalBox(props = {}) {
    return new St.BoxLayout({
        ...props,
        ...(HAS_BOX_ORIENTATION
            ? { orientation: Clutter.Orientation.VERTICAL }
            : { vertical: true }),
    });
}

/**
 * Create a styled action button with accessible metadata.
 *
 * @param {string} label
 * @param {string} styleClass
 * @param {string} accessibleName
 * @param {Function} onClick
 * @returns {St.Button}
 */
export function createActionButton(label, styleClass, accessibleName, onClick) {
    const btn = new St.Button({
        label,
        style_class: `purgeport-btn ${styleClass}`,
        accessible_name: accessibleName,
        can_focus: true,
    });
    btn.connect('clicked', onClick);
    return btn;
}

/**
 * Build a port/process row with separate Kill (SIGTERM) and SIGKILL buttons.
 *
 * @param {{pid: string, port: string, user: string, command: string, args: string, process: string}} entry
 * @param {{onTerminate: (entry: object, force: boolean, termBtn: St.Button, killBtn: St.Button) => void}} handlers
 * @returns {St.BoxLayout}
 */
export function createPortRow(entry, { onTerminate }) {
    const row = new St.BoxLayout({
        style_class: 'purgeport-row',
        x_expand: true,
    });

    const infoBox = createVerticalBox({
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

    termBtn = createActionButton(
        _('Kill'),
        'purgeport-btn-term',
        `${_('Terminate PID')} ${entry.pid} (SIGTERM)`,
        () => onTerminate(entry, false, termBtn, killBtn)
    );

    killBtn = createActionButton(
        _('SIGKILL'),
        'purgeport-btn-kill',
        `${_('Force kill PID')} ${entry.pid} (SIGKILL)`,
        () => onTerminate(entry, true, termBtn, killBtn)
    );

    actionsBox.add_child(termBtn);
    actionsBox.add_child(killBtn);

    row.add_child(infoBox);
    row.add_child(actionsBox);
    return row;
}

/**
 * Build the setup guidance card shown when the `purgeport` CLI is missing.
 *
 * @param {{onCopy: () => void, onRetry: () => void}} handlers
 * @returns {St.BoxLayout}
 */
export function createMissingCliCard({ onCopy, onRetry }) {
    const card = createVerticalBox({
        style_class: 'purgeport-missing-card',
        x_expand: true,
    });

    const heading = new St.Label({
        text: _('purgeport CLI not found'),
        style_class: 'purgeport-missing-title',
    });

    const desc = new St.Label({
        text: _('This extension requires the purgeport CLI (v1.5.0+) and lsof/ps to scan and terminate listening ports.'),
        style_class: 'purgeport-missing-desc',
        x_expand: true,
    });
    desc.clutter_text.line_wrap = true;

    const cmdLabel = new St.Label({
        text: INSTALL_COMMAND,
        style_class: 'purgeport-missing-cmd',
        x_expand: true,
    });

    const actions = new St.BoxLayout({
        style_class: 'purgeport-missing-actions',
    });

    const copyBtn = createActionButton(
        _('Copy Command'),
        'purgeport-btn-copy',
        _('Copy npm install command to clipboard'),
        onCopy
    );

    const retryBtn = createActionButton(
        _('Retry'),
        'purgeport-btn-term',
        _('Check for purgeport CLI again'),
        onRetry
    );

    actions.add_child(copyBtn);
    actions.add_child(retryBtn);

    card.add_child(heading);
    card.add_child(desc);
    card.add_child(cmdLabel);
    card.add_child(actions);
    return card;
}
