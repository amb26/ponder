<fluid-import src="./energy-historyChart.vue"></fluid-import>
<fluid-import src="./energy-extrapolatedChart.vue"></fluid-import>
<script>
"use strict";

/* Both charts together - each a top-level widget of its own, energy.historyChart and energy.extrapolatedChart. */
fluid.def("energy.driver", {
    $layers: "fluid.component",
    historyChart: { $component: { $layers: "energy.historyChart" } },
    extrapolatedChart: { $component: { $layers: "energy.extrapolatedChart" } }
});
</script>
<template>
<main class="energy-driver">
  <div @id="historyChart"></div>
  <div @id="extrapolatedChart"></div>
</main>
</template>
<style>
.energy-driver { max-width: 720px; margin: 0 auto; padding: 1rem; }
</style>
