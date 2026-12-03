<fluid-import src="./energy-chartBase.vue"></fluid-import>
<fluid-import src="./energy-dataHistory.vue"></fluid-import>
<fluid-import src="./energy-dataExtrapolated.vue"></fluid-import>
<fluid-import src="./energy-chartSvg.vue"></fluid-import>
<fluid-import src="./energy-chartChartJs.vue"></fluid-import>
<script>
"use strict";

/* Concrete charts: renderer layer + data layer, both resting on energy.chartBase. */
fluid.def("energy.historyChart", { $layers: ["energy.chartSvg", "energy.dataHistory"] });
fluid.def("energy.extrapolatedChart", { $layers: ["energy.chartChartJs", "energy.dataExtrapolated"] });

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
