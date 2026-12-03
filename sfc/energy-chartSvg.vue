<script>
"use strict";

var energy = window.energy = window.energy || {};
/* Renderer layer 1: dependency-free SVG, standing in for the app-native chart widget. */
energy.renderSvg = function (container, labels, series, yMin, yMax, yTitle) {
    var root = energy.el(container);
    if (!root) { return; }
    var area = energy.ensure(root, "energy-area");
    var W = 680, H = 380, m = { l: 62, r: 12, t: 10, b: 56 }, P = energy.palette;
    var lmin = Math.log10(yMin), lmax = Math.log10(yMax);
    var x = function (i) { return m.l + i * (W - m.l - m.r) / Math.max(labels.length - 1, 1); };
    var y = function (v) { return m.t + (lmax - Math.log10(v)) / (lmax - lmin) * (H - m.t - m.b); };
    var out = ["<svg viewBox='0 0 " + W + " " + H + "' width='100%' height='100%' role='img' aria-label='" + yTitle + "'>"];
    energy.logTickValues.filter(function (v) { return v >= yMin && v <= yMax; }).forEach(function (v) {
        out.push("<line x1='" + m.l + "' x2='" + (W - m.r) + "' y1='" + y(v) + "' y2='" + y(v) + "' stroke='" + P.grid + "'/>");
        out.push("<text x='" + (m.l - 6) + "' y='" + (y(v) + 4) + "' text-anchor='end' font-size='11' fill='" + P.gray + "'>" + v.toLocaleString() + "</text>");
    });
    labels.forEach(function (lab, i) {
        out.push("<text transform='translate(" + x(i) + "," + (H - m.b + 14) + ") rotate(-45)' text-anchor='end' font-size='11' fill='" + P.gray + "'>" + lab + "</text>");
    });
    out.push("<text transform='translate(14," + (H - m.b) / 2 + ") rotate(-90)' text-anchor='middle' font-size='11' fill='" + P.gray + "'>" + yTitle + "</text>");
    series.forEach(function (s) {
        var pts = [];
        s.data.forEach(function (v, i) { if (v != null) { pts.push(x(i).toFixed(1) + "," + y(v).toFixed(1)); } });
        out.push("<polyline fill='none' stroke='" + s.color + "' stroke-width='" + s.width + "' stroke-linecap='round' stroke-linejoin='round'" +
            (s.dash.length ? " stroke-dasharray='" + s.dash.join(" ") + "'" : "") + (s.faint ? " stroke-opacity='0.55'" : "") +
            " points='" + pts.join(" ") + "'><title>" + s.label + "</title></polyline>");
    });
    out.push("</svg>");
    area.innerHTML = out.join("");
};

fluid.def("energy.chartSvg", {
    $layers: "energy.chartBase",
    renderEffect: "$effect:energy.renderSvg({self}.view.container, {self}.labels, {self}.series, {self}.yMin, {self}.yMax, {self}.yTitle)"
});
</script>
