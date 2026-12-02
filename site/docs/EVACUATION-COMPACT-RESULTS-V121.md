# Compact evacuation comparison results

Completed door comparisons now have a three-row summary inside the existing evacuation control sheet. The card carries `simMobileQuick`, so it remains available when phone controls are collapsed. It shows both doors, courtyard only and rear only, with a quickest label and time differences only when at least two completed choices share the current people and starting positions.

Incomplete choices say “Incomplete” and show the remaining population when recorded. Choices without a matching result say “Not run”. Previous results remain in the existing detailed cards when the population or starts change. The compact view reads the same stored measurements and shares the same ranking helper as the detailed cards; it does not run another simulation.

“View details” expands the existing phone sheet using its current toggle and scrolls to the full results. It introduces no floating control or new navigation mode. Opening evacuation also passes the selected building scope to the scene before reset, allowing the current-school geometry to be selected before routing.

Validation:

- `node tools/test_evacuation_compact_results_v121.cjs`
- `node tools/test_evacuation_compact_scene_v121.cjs`
- `node tools/test_evacuation_auto_compare.cjs`
- `node tools/test_evacuation_auto_compare_scene.cjs`

The scene tests use the actual campus data and UI handlers with a lightweight DOM, without a browser or renderer. Phone layout requires browser verification.
