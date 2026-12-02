# Per-tank use and seven-day rain scenarios

The rain panel keeps the existing 18-second physical storm preview. Its tank settings now also support independent daily demand for RT01, RT02 and RT03 and a separate seven-day forecast. These are illustrative scenarios, not measured weather, consumption or current tank readings.

## Controls and settings

Under **Potential tank storage · scenario inputs**, each tank has capacity, initial level and use in litres/day. Editing **Total use** divides that total equally across the three tanks, preserving older saved-view links. The tank fields can then change that split. Both sets of controls update together.

The seven editable rainfall values are in millimetres/day. Presets provide 20 mm on day 1 followed by six dry days, or seven dry days. Presets change only the forecast; they do not start or replay the physical storm. The default seven-day sequence and demands are all zero until the user sets them.

`HopeRainUI.getSettings().storage` adds:

| Field | Accepted values | Default |
|---|---|---|
| `dailyByTank.RT01`, `.RT02`, `.RT03` | 0–50,000 litres/day per tank | 0 each |
| `rainDays` | Exactly seven numbers, 0–250 mm/day each | Seven zeros |
| `dailyUse` | Legacy total, 0–150,000 litres/day | Sum of tank demands |

`configureStorage()` reads a legacy total first, then applies any per-tank values. Therefore a modern shared view can safely include both the derived total and its independent demands. `getStorage()` returns copies of nested settings. `HopeRainUI.applySettings()` already restores these storage fields. The shared-view sanitizer must explicitly allow the new nested fields and updated total limit.

## Calculation

`HopeRainDays.calculate()` is a pure numeric model in `dist/assets/hope-rain-days.js`. `HopeRainModel.sequenceResult()` supplies the actual selected variant's routed roof areas, tank capacities, initial percentages, runoff fraction and demands.

Each forecast starts from the selected initial tank levels. It does **not** add the animated preview's current storm result. Every day, for each tank independently:

1. Roof inflow is catchment area × rainfall × runoff fraction. A millimetre over a square metre yields one litre.
2. Rain fills the tank up to capacity; the rest is potential excess.
3. The tank supplies its daily demand from the remaining water. Unavailable demand becomes a shortfall.

This deliberately assumes rain arrives before daily use. It is conservative about storage overflow compared with water withdrawn continuously during rainfall. The original storm preview keeps its constant inflow/use calculation and existing event duration; it now uses each tank's demand rather than always dividing use equally.

No transfers between tanks are assumed. Results show each tank's day-7 storage, cumulative shortfall and remaining dry days; the summary shows total inflow, supplied water and potential excess. Dry days left means day-7 storage / unchanged daily demand with no future rain. Campus days left is the minimum among tanks with positive demand, since spare water in one tank cannot automatically serve another. A zero-demand tank shows **No use set**, not a numeric duration.

The daily balance is `start + inflow = end + excess + supplied`, and demand is `supplied + shortfall`. Storage stays between zero and the selected capacity. Catchment areas, connections, initial levels, weather and demand remain scenario assumptions; the UI says this explicitly.

## Integration and checks

`node tools/install-rain-days-v121.cjs dist/index.html` embeds the pure model inside the existing rain-model script and applies guarded, targeted model/UI changes. It refuses changed baseline anchors and makes no write if already installed. Keeping the existing script position preserves the scene harness's script ordering.

Checks:

- `node tools/test_rain_days_v121.cjs`: pure model conservation, capacity, dry spells, zero demand, weather sequences, independent demands, rejected invalid inputs, original storm compatibility, routed areas, immutable settings, inline syntax and installer idempotence.
- `node tools/test_rain_days_inputs_v121.cjs`: actual model/UI input handlers, synchronized controls, presets, forecast isolation, settings restoration and reset through the existing scene harness.
- Existing rain input/storage/flow/clock tests remain applicable.

No deployment or automated publishing is added.
