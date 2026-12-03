<script>
"use strict";

/* Data layer: the history of the best frontier model's energy per task. */
fluid.def("energy.dataHistory", {
    $layers: "energy.chartBase",
    title: "Estimated energy per successful 1-hour coding task, best frontier model at each date",
    labels: ["Nov 24", "Feb 25", "May 25", "Aug 25", "Nov 25", "Feb 26", "May 26", "Aug 26", "Nov 26"],
    yMin: 100,
    rawSeries: [
        { label: "Total (energy per attempt ÷ success rate)", color: "blue", width: 2.5,
            data: [6430, 3420, 2200, 1450, 940, 620, 470, 350, 270] },
        { label: "Energy per attempt only", color: "orange", width: 2.5,
            data: [2250, 1710, 1300, 990, 750, 570, 430, 330, 250] }
    ]
});
</script>
