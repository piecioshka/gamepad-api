// # Gamepad API
//
// ### _Events for the first connected gamepad_.
//
// ```js
// const GamepadAPI = require('gamepad-api');
//
// GamepadAPI.on('joystick:left', function (direction) {
//     console.log('move left joystick', direction);
// });
// ```
//
// Buttons follow the W3C "standard" mapping:
// https://www.w3.org/TR/gamepad/#remapping

'use strict';

var SuperEventEmitter = require('super-event-emitter').SuperEventEmitter;

// Indexes of `gamepad.buttons` in the standard mapping.
var BUTTONS = {
    CROSS: 0,
    CIRCLE: 1,
    SQUARE: 2,
    TRIANGLE: 3,
    L1: 4,
    R1: 5,
    L2: 6,
    R2: 7,
    SELECT: 8,
    START: 9,
    UP: 12,
    DOWN: 13,
    LEFT: 14,
    RIGHT: 15,
    PS: 16
};

// Indexes of `gamepad.axes` in the standard mapping.
var AXES = {
    LEFT_X: 0,
    LEFT_Y: 1,
    RIGHT_X: 2,
    RIGHT_Y: 3
};

var EVENTS = {
    ARROW_UP: 'arrow:up',
    ARROW_RIGHT: 'arrow:right',
    ARROW_DOWN: 'arrow:down',
    ARROW_LEFT: 'arrow:left',

    SHAPE_TRIANGLE: 'shape:triangle',
    SHAPE_CIRCLE: 'shape:circle',
    SHAPE_CROSS: 'shape:cross',
    SHAPE_SQUARE: 'shape:square',

    SPECIAL_SELECT: 'special:select',
    SPECIAL_START: 'special:start',
    SPECIAL_PS: 'special:ps',

    EXTRA_L1: 'extra:l1',
    EXTRA_L2: 'extra:l2',

    EXTRA_R1: 'extra:r1',
    EXTRA_R2: 'extra:r2',

    JOYSTICK_LEFT: 'joystick:left',
    JOYSTICK_RIGHT: 'joystick:right'
};

// Button index => event, in the order events are emitted.
var BUTTON_EVENTS = [
    [BUTTONS.UP, EVENTS.ARROW_UP],
    [BUTTONS.RIGHT, EVENTS.ARROW_RIGHT],
    [BUTTONS.DOWN, EVENTS.ARROW_DOWN],
    [BUTTONS.LEFT, EVENTS.ARROW_LEFT],
    [BUTTONS.TRIANGLE, EVENTS.SHAPE_TRIANGLE],
    [BUTTONS.CIRCLE, EVENTS.SHAPE_CIRCLE],
    [BUTTONS.CROSS, EVENTS.SHAPE_CROSS],
    [BUTTONS.SQUARE, EVENTS.SHAPE_SQUARE],
    [BUTTONS.SELECT, EVENTS.SPECIAL_SELECT],
    [BUTTONS.START, EVENTS.SPECIAL_START],
    [BUTTONS.PS, EVENTS.SPECIAL_PS],
    [BUTTONS.L1, EVENTS.EXTRA_L1],
    [BUTTONS.L2, EVENTS.EXTRA_L2],
    [BUTTONS.R1, EVENTS.EXTRA_R1],
    [BUTTONS.R2, EVENTS.EXTRA_R2]
];

var Gamepad = SuperEventEmitter.mixin({});

// Maximum number of connected pads.
Gamepad.MAX_PADS = 4;

// How often (ms) a connected pad is read. Held buttons repeat their event.
Gamepad.POLL_INTERVAL = 180;

// How far (0-1) a stick must lean to count as a direction (ignores drift).
Gamepad.AXIS_THRESHOLD = 0.5;

Gamepad.EVENTS = EVENTS;
Gamepad.BUTTONS = BUTTONS;

var timer = null;

function getPads() {
    var nav = typeof navigator === 'undefined' ? null : navigator;
    if (!nav || typeof nav.getGamepads !== 'function') {
        return [];
    }
    return Array.prototype.slice.call(nav.getGamepads() || [], 0, Gamepad.MAX_PADS);
}

/**
 * Return the first connected pad or null.
 *
 * @returns {Gamepad|null}
 */
function getActivePad() {
    var pads = getPads();
    for (var i = 0; i < pads.length; ++i) {
        if (pads[i] && pads[i].connected) {
            return pads[i];
        }
    }
    return null;
}

function isPressed(pad, index) {
    return Boolean(pad.buttons[index] && pad.buttons[index].pressed);
}

function stickState(pad, axisX, axisY) {
    var x = Number(pad.axes[axisX]) || 0;
    var y = Number(pad.axes[axisY]) || 0;
    var limit = Gamepad.AXIS_THRESHOLD;
    return {
        right: x >= limit,
        left: x <= -limit,
        down: y >= limit,
        up: y <= -limit,
        x: x,
        y: y
    };
}

function emitStick(event, state) {
    if (state.right || state.left || state.down || state.up) {
        Gamepad.emit(event, state);
    }
}

/**
 * Read the first connected pad once and emit events for everything that is
 * pressed or leaned. It runs automatically while a pad is connected; call it
 * yourself to drive the pad from your own game loop.
 */
Gamepad.poll = function () {
    var pad = getActivePad();
    if (!pad) {
        return;
    }

    emitStick(EVENTS.JOYSTICK_LEFT, stickState(pad, AXES.LEFT_X, AXES.LEFT_Y));
    emitStick(EVENTS.JOYSTICK_RIGHT, stickState(pad, AXES.RIGHT_X, AXES.RIGHT_Y));

    BUTTON_EVENTS.forEach(function (entry) {
        if (isPressed(pad, entry[0])) {
            Gamepad.emit(entry[1]);
        }
    });
};

function start() {
    if (timer === null) {
        timer = setInterval(Gamepad.poll, Gamepad.POLL_INTERVAL);
    }
}

function stop() {
    if (timer !== null && getActivePad() === null) {
        clearInterval(timer);
        timer = null;
    }
}

// Nothing to listen to without a browser, e.g. during server-side rendering.
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('gamepadconnected', function (evt) {
        console.info('Gamepad: Connected: ' + evt.gamepad.id);
        start();
    });

    window.addEventListener('gamepaddisconnected', function (evt) {
        console.info('Gamepad: Disconnected: ' + evt.gamepad.id);
        stop();
    });
}

module.exports = Gamepad;
