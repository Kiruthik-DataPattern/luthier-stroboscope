# Luthier Stroboscope

A two-level timing simulation on acoustic workshop benches. Move a tuning
carriage between spinning gears, flash the stroboscope when each pointer crosses
its teal safe arc, and keep two batteries charged. The second bench adds taut
strings that can only be crossed with a dash.

## Run it

Open `index.html` in a browser. No build step, dependencies or network access.

## Controls

| Action | Key |
| --- | --- |
| Move | `A` / `D` or `&larr;` / `&rarr;` |
| Flash stroboscope | `Space` or click the canvas |
| Dash | `Shift` |
| Restart | `R` or the restart button |

Touch buttons appear on narrow screens.

## Rules

- Stand within range of an unfrozen gear and flash while its pointer is inside
  the highlighted arc. A miss costs extra charge and slightly speeds the gear.
- The flash battery spends 20 per flash and recharges at 9 per second.
- The dash battery spends 35 per dash and recharges at 7 per second. A dash
  lasts 0.18 seconds and makes the carriage immune to strings.
- Level 1 has two wide-arc gears. Level 2 has three narrow-arc gears plus two
  patrolling strings. Three hits fail the level.
- Score: 400 per frozen gear, 1200 per bench, plus a time bonus. Best score is
  saved locally.

## Tests

```
node tests/smoke.js
node tests/progression.js
node tests/damage.js
```

Built with plain HTML, CSS and JavaScript. No assets or libraries.
