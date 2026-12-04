<fluid-import src="./energy-chartBase.vue"></fluid-import>
<fluid-import src="./energy-chartSvg.vue"></fluid-import>
<fluid-import src="./energy-dataHistory.vue"></fluid-import>
<script>
"use strict";

/* Top-level widget: the history of the best frontier model's energy per task, drawn as SVG. */
fluid.def("energy.historyChart", { $layers: ["fluid.topLevelWidget", "energy.chartSvg", "energy.dataHistory"] });
</script>
