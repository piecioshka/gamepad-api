// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const require = createRequire(import.meta.url);
const SCRIPT = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    '../src/gamepad-api.js'
);

// W3C "standard" mapping, https://www.w3.org/TR/gamepad/#remapping
const STANDARD = {
    cross: 0, circle: 1, square: 2, triangle: 3,
    l1: 4, r1: 5, l2: 6, r2: 7,
    select: 8, start: 9,
    up: 12, down: 13, left: 14, right: 15,
    ps: 16
};

let pads;

function fakePad({ pressed = [], axes = [0, 0, 0, 0], index = 0 } = {}) {
    const buttons = Array.from({ length: 17 }, (_, i) => ({
        pressed: pressed.includes(i),
        value: pressed.includes(i) ? 1 : 0
    }));
    return { id: `pad ${index}`, index, connected: true, mapping: 'standard', buttons, axes };
}

function load() {
    delete require.cache[SCRIPT];
    return require(SCRIPT);
}

function connect(pad) {
    pads[pad.index] = pad;
    const evt = new Event('gamepadconnected');
    evt.gamepad = pad;
    window.dispatchEvent(evt);
}

function disconnect(pad) {
    pads[pad.index] = null;
    const evt = new Event('gamepaddisconnected');
    evt.gamepad = pad;
    window.dispatchEvent(evt);
}

describe('gamepad-api', () => {
    let Gamepad;

    beforeEach(() => {
        pads = [null, null, null, null];
        navigator.getGamepads = () => pads;
        vi.spyOn(console, 'info').mockImplementation(() => {});
        Gamepad = load();
    });

    afterEach(() => {
        pads.filter(Boolean).forEach(disconnect);
        Gamepad.off();
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    function eventsFor(pad) {
        pads[0] = pad;
        const events = [];
        Gamepad.on('*', (name, payload) => events.push([name, payload]));
        Gamepad.poll();
        return events;
    }

    it('can be required without a browser (SSR)', () => {
        const output = execFileSync(
            process.execPath,
            ['-e', 'console.log(typeof require(process.argv[1]).on)', SCRIPT],
            { encoding: 'utf8' }
        );
        expect(output.trim()).toBe('function');
    });

    it.each([
        ['up', 'arrow:up'],
        ['right', 'arrow:right'],
        ['down', 'arrow:down'],
        ['left', 'arrow:left'],
        ['triangle', 'shape:triangle'],
        ['circle', 'shape:circle'],
        ['cross', 'shape:cross'],
        ['square', 'shape:square'],
        ['select', 'special:select'],
        ['start', 'special:start'],
        ['ps', 'special:ps'],
        ['l1', 'extra:l1'],
        ['l2', 'extra:l2'],
        ['r1', 'extra:r1'],
        ['r2', 'extra:r2']
    ])('maps the standard %s button to %s', (button, event) => {
        const events = eventsFor(fakePad({ pressed: [STANDARD[button]] }));
        expect(events.map(([name]) => name)).toEqual([event]);
    });

    it('emits the left joystick direction from axes 0 and 1', () => {
        const events = eventsFor(fakePad({ axes: [0.8, -0.9, 0, 0] }));
        expect(events).toEqual([
            ['joystick:left', { right: true, left: false, down: false, up: true, x: 0.8, y: -0.9 }]
        ]);
    });

    it('emits the right joystick direction from axes 2 and 3', () => {
        const events = eventsFor(fakePad({ axes: [0, 0, -0.7, 0.6, 0, 0] }));
        expect(events.map(([name]) => name)).toEqual(['joystick:right']);
        expect(events[0][1]).toMatchObject({ left: true, down: true, x: -0.7, y: 0.6 });
    });

    it('ignores small stick drift', () => {
        expect(eventsFor(fakePad({ axes: [0.2, -0.3, 0.1, 0.4] }))).toEqual([]);
    });

    it('does nothing without a connected pad', () => {
        expect(eventsFor(null)).toEqual([]);
    });

    it('polls while a pad is connected and stops after the last one leaves', () => {
        vi.useFakeTimers();
        const pressed = vi.fn();
        Gamepad.on('shape:cross', pressed);

        const first = fakePad({ pressed: [STANDARD.cross], index: 0 });
        const second = fakePad({ index: 1 });
        connect(first);
        connect(second);
        vi.advanceTimersByTime(Gamepad.POLL_INTERVAL);
        expect(pressed).toHaveBeenCalledTimes(1);

        disconnect(second);
        vi.advanceTimersByTime(Gamepad.POLL_INTERVAL);
        expect(pressed).toHaveBeenCalledTimes(2);

        disconnect(first);
        vi.advanceTimersByTime(Gamepad.POLL_INTERVAL * 3);
        expect(pressed).toHaveBeenCalledTimes(2);
    });
});
