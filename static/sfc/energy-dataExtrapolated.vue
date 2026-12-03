<script>
"use strict";

/* Data layer: frontier vs flash, extrapolated past the history. */
var energy = window.energy = window.energy || {};
energy.nul = energy.nul || (n => Array(n).fill(null));

fluid.def("energy.dataExtrapolated", {
    $layers: "energy.chartBase",
    title: "Frontier vs flash, with extrapolation to frontier reaching today's flash cost",
    labels: ["Nov 24", "Feb 25", "May 25", "Aug 25", "Nov 25", "Feb 26", "May 26", "Aug 26", "Nov 26"].concat(["Feb 27", "May 27", "Aug 27", "Nov 27", "Feb 28", "May 28", "Aug 28"]),
    yMin: 2,
    rawSeries: [
        { label: "Frontier, per success", color: "blue", width: 2.5, data: [6430, 3420, 2200, 1450, 940, 620, 470, 350, 270, ...energy.nul(7)] },
        { label: "Frontier extrap.", legend: false, color: "blue", width: 2.5, dash: [6, 4], data: [...energy.nul(8), 270, 205, 156, 118, 90, 68, 52, 39] },
        { label: "Frontier, per attempt", color: "blue", width: 1, faint: true, data: [2250, 1710, 1300, 990, 750, 570, 430, 330, 250, ...energy.nul(7)] },
        { label: "Frontier attempt extrap.", legend: false, color: "blue", width: 1, faint: true, dash: [6, 4], data: [...energy.nul(8), 250, 191, 145, 110, 84, 63, 48, 37] },
        { label: "Flash, per success", color: "orange", width: 2.5, data: [5500, 2250, 1230, 664, 296, 119, 86, 66, 50, ...energy.nul(7)] },
        { label: "Flash extrap.", legend: false, color: "orange", width: 2.5, dash: [6, 4], data: [...energy.nul(8), 50, 32, 21, 14, 9.5, 6.8, 5.2, 4.0] },
        { label: "Flash, per attempt", color: "orange", width: 1, faint: true, data: [225, 171, 130, 99, 75, 57, 43, 33, 25, ...energy.nul(7)] },
        { label: "Flash attempt extrap.", legend: false, color: "orange", width: 1, faint: true, dash: [6, 4], data: [...energy.nul(8), 25, 19, 14.4, 11, 8.3, 6.3, 4.8, 3.7] },
        { label: "Human, per hour of life (~2,000 Wh-eq)", color: "gray", width: 2, dash: [6, 4], data: Array(16).fill(2000) },
        { label: "Flash today (50 Wh)", color: "orange", width: 1.5, dash: [2, 3], data: [...energy.nul(8), ...Array(8).fill(50)] }
    ]
});
</script>
