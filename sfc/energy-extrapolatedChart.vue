<fluid-import src="./energy-chartBase.vue"></fluid-import>
<fluid-import src="./energy-chartChartJs.vue"></fluid-import>
<fluid-import src="./energy-dataExtrapolated.vue"></fluid-import>
<script>
"use strict";

/* Top-level widget: frontier vs flash, extrapolated past the history, drawn by Chart.js. */
fluid.def("energy.extrapolatedChart", { $layers: ["fluid.topLevelWidget", "energy.chartChartJs", "energy.dataExtrapolated"] });
</script>
