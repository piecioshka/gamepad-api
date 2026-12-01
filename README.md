# gamepad-api

[![node version](https://img.shields.io/node/v/gamepad-api.svg)](https://www.npmjs.com/package/gamepad-api)
[![npm version](https://badge.fury.io/js/gamepad-api.svg)](https://badge.fury.io/js/gamepad-api)
[![downloads count](https://img.shields.io/npm/dt/gamepad-api.svg)](https://www.npmjs.com/package/gamepad-api)
[![size](https://packagephobia.com/badge?p=gamepad-api)](https://packagephobia.com/result?p=gamepad-api)
[![license](https://img.shields.io/npm/l/gamepad-api.svg)](https://piecioshka.mit-license.org)

🔨 Used `Gamepad API` to setup wrapper for nicer usage.

## Preview 🎉

<https://piecioshka.github.io/gamepad-api/demo/>

## Usage

Installation:

```bash
npm install gamepad-api
```

```javascript
const GamepadAPI = require('gamepad-api'); // or: import GamepadAPI from 'gamepad-api';

GamepadAPI.on('shape:cross', function () {
    // jump!
});

GamepadAPI.on('joystick:left', function (direction) {
    // { up, down, left, right, x, y }
});
```

With a `<script>` tag (e.g. `https://unpkg.com/gamepad-api`) the library is available as `window.GamepadAPI`. Note that `window.Gamepad` is the browser's own interface, not this library.

The first connected pad is read every `GamepadAPI.POLL_INTERVAL` ms (180) and an event is emitted for every pressed button, so a held button repeats its event. To read the pad in your own game loop, call `GamepadAPI.poll()`.

Buttons follow the [W3C standard mapping](https://www.w3.org/TR/gamepad/#remapping) used by modern browsers for Xbox, PlayStation and most other pads. Requiring the package on the server (SSR) is safe.

## API / Supported events

 - Joysticks
     - `joystick:left` - when user use left joystick
     - `joystick:right` - when user use right joystick
     - payload: `{ up, down, left, right, x, y }`, a direction is `true` when the stick leans more than `GamepadAPI.AXIS_THRESHOLD` (0.5), `x` and `y` are the raw values from -1 to 1

 - Arrows
     - `arrow:up`
     - `arrow:right`
     - `arrow:down`
     - `arrow:left`

 - Shapes
     - `shape:triangle`
     - `shape:circle`
     - `shape:cross`
     - `shape:square`

 - Special
     - `special:select`
     - `special:start`
     - `special:ps`

 - Extras
     - `extra:l1`
     - `extra:l2`
     - `extra:r1`
     - `extra:r2`

## Gamepad API

More details in specification: https://www.w3.org/TR/gamepad/

![](https://w3c.github.io/gamepad/standard_gamepad.svg)

## Thanks

Thanks ben@daisyowl.com for https://html5gamepad.com/.

## License

[The MIT License](https://piecioshka.mit-license.org) @ 2026
