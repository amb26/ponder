<script>
"use strict";

/* Shared pure helpers for both energy chart renderers, held with the layer they serve. */
var energy = window.energy || {};
window.energy = energy;

energy.palette = { blue: "#2a78d6", orange: "#eb6834", gray: "#898781", grid: "rgba(137,135,129,0.18)" };
energy.logTickValues = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];

energy.el = function (container) {
    return container && container.jquery ? container[0] : container;
};

/* Resolve a raw series list against the palette into render specs shared by both renderers. */
energy.buildSeries = function (palette, raw) {
    return raw.map(function (s) {
        return {
            label: s.label, data: s.data, legend: s.legend !== false,
            color: palette[s.color] || s.color, width: s.width || 2,
            dash: s.dash || [], faint: !!s.faint
        };
    });
};

energy.legendHtml = function (series) {
    return series.filter(function (s) { return s.legend; }).map(function (s) {
        var st = s.dash.length ? "border-top:" + Math.max(s.width, 1) + "px " + (s.dash[0] <= 2 ? "dotted " : "dashed ") + s.color :
            "border-top:" + Math.max(s.width, 1) + "px solid " + s.color;
        return "<span class='energy-key'><span style='width:18px;" + st + (s.faint ? ";opacity:.55" : "") + "'></span>" + s.label + "</span>";
    }).join("");
};

energy.ensure = function (root, cls, tag) {
    var node = root.querySelector("." + cls);
    if (!node) {
        node = document.createElement(tag || "div");
        node.className = cls;
        root.appendChild(node);
    }
    return node;
};

energy.renderLegend = function (container, series) {
    var root = energy.el(container);
    if (root) {
        energy.ensure(root, "energy-legend").innerHTML = energy.legendHtml(series);
    }
};

/* Weakest shared layer: chart spec, legend, and layout common to every renderer. */
fluid.def("energy.chartBase", {
    $layers: "fluid.component",
    title: "",
    yTitle: "Wh per one-hour task (log)",
    yMin: 100,
    yMax: 10000,
    labels: [],
    rawSeries: [],
    palette: energy.palette,
    series: { $compute: { func: (palette, raw) => energy.buildSeries(palette, raw), args: ["{self}.palette", "{self}.rawSeries"] } },
    legendEffect: "$effect:energy.renderLegend({self}.view.container, {self}.series)"
});
</script>
<template>
<figure class="energy-chart">
  <figcaption class="energy-title">@{title}</figcaption>
  <div class="energy-legend"></div>
  <div class="energy-area"></div>
</figure>
</template>
<style>
.energy-chart { margin: 1rem 0 2rem; font-family: system-ui, sans-serif; }
.energy-title { font-size: 15px; font-weight: 500; margin-bottom: 6px; }
.energy-legend { display: flex; flex-wrap: wrap; gap: 14px; margin-bottom: 8px; font-size: 12px; color: #52514e; }
.energy-key { display: flex; align-items: center; gap: 5px; }
.energy-area { position: relative; width: 100%; height: 380px; }
</style>
