<script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js" data-fl-scope="global" fluid-client></script>
<script>
"use strict";

var energy = window.energy = window.energy || {};
/* Renderer layer 2: Chart.js canvas, as in the iframe widget. */
energy.renderChartJs = function (container, labels, series, yMin, yMax, yTitle) {
    var root = energy.el(container);
    if (!root) { return; }
    if (!window.Chart) {
        setTimeout(function () { energy.renderChartJs(container, labels, series, yMin, yMax, yTitle); }, 50);
        return;
    }
    var area = energy.ensure(root, "energy-area");
    var canvas = energy.ensure(area, "energy-canvas", "canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", yTitle);
    if (canvas._energyChart) { canvas._energyChart.destroy(); }
    var P = energy.palette;
    canvas._energyChart = new window.Chart(canvas, {
        type: "line",
        data: { labels: labels, datasets: series.map(function (s) {
            return { label: s.label, data: s.data, borderColor: s.faint ? s.color + "88" : s.color, backgroundColor: s.color,
                borderWidth: s.width, borderDash: s.dash, pointRadius: 0, pointHoverRadius: 4, tension: 0.25, borderCapStyle: "round" };
        }) },
        options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "index", intersect: false },
            plugins: { legend: { display: false }, tooltip: { filter: function (i) { return i.raw != null; },
                callbacks: { label: function (c) { return c.dataset.label + ": " + Math.round(c.raw * 10) / 10 + " Wh"; } } } },
            scales: {
                y: { type: "logarithmic", min: yMin, max: yMax, title: { display: true, text: yTitle, color: P.gray },
                    ticks: { color: P.gray, callback: function (v) { return energy.logTickValues.indexOf(v) >= 0 ? v.toLocaleString() : ""; } },
                    grid: { color: P.grid } },
                x: { ticks: { color: P.gray, autoSkip: false, maxRotation: 45 }, grid: { display: false } }
            } }
    });
};

fluid.def("energy.chartChartJs", {
    $layers: "energy.chartBase",
    renderEffect: "$effect:energy.renderChartJs({self}.view.container, {self}.labels, {self}.series, {self}.yMin, {self}.yMax, {self}.yTitle)"
});
</script>
