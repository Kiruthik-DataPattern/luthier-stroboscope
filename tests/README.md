# Headless checks

Run from the project root with Node (no packages required):

```
node tests/smoke.js
node tests/progression.js
node tests/damage.js
```

`harness.js` stubs the DOM and canvas and drives the same fixed-step frame loop
the browser uses. Progression actually times flashes by setting gear angles to
their safe arcs, so it exercises the real flash rule.
