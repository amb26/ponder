---
title: "Carbon footprint of human developers"
date: 2026-11-30
---

One of Clayton Lewis' reflections on Clemens and my contribution to tomorrow's [Winter Substrates workshop](https://luma.com/22dqjy3t), "Slop as a Language Design Problem) (in print) asked about how much of our analysis would be valid if the energetic costs of running LLMs decreased greatly. This prompted me to speculate what the status quo already was with respect to carbon usage and was sobered to be told by Claude that frontier LLMs already reached energy parity with human developers at their desks some in late 2025.

The whole exchange follows, complete with its graphs, delivered by wend's new [PTF](/docs/fluid-ptf/)-based Infusion widget support. Another interesting observation is that future frontier models will reach energy parity with today's flash models in 2-4 years - unfortunately they will be racing the AI apocalypse, where we will see data centre contents being hawked on street corners by forklift trucks, to do so.


<div class="claude-interaction">


<div class="human-question">

Could you make an attempt to compare the carbon emissions produced by human coders with respect to a selection of agents (mixture of flash-grade and frontier) models based on some published figures of equivalent work-times on tasks of comparable difficulty. Produce variants of these figures that also try to on the one hand account for the amortised costs of training a model over its expected lifetime, as well as its actual emissions during training, and on the other hand that human coders will spend some proportion of their time sleeping rather than working.
</div>

I'll pull current figures for task time-horizons, per-task agent energy, and training emissions, then build the comparison.

# Carbon per hour of coding work: human developers vs AI agents (frontier and flash models)

The answer depends almost entirely on what you count for the human. If you count only the electricity a developer's own computer uses while working, the human is cleaner than a frontier agent. If you count the developer's whole lifestyle footprint and spread it over the hours they actually work, an agent comes out about 10–150 times lower. These are rough estimates: the AI figures rely on outside estimates, and the AI labs publish very little themselves.

## How I compared them

**The unit of work.** I used "one task that would take a skilled human about an hour." METR's benchmark measures AI ability in exactly these terms: the human task length at which a model succeeds about half the time. Claude Opus 4.6 is measured at a 50% time horizon of roughly 14.5 hours. The benchmark is close to its ceiling, so recent models' scores are sensitive to analysis choices. Even so, an hour-long task is well within what frontier models can do. I assumed:
- **Frontier models** (Opus- or GPT-5-class) succeed about 80% of the time on such a task.
- **Flash-class models** (Haiku, Gemini Flash and similar) succeed about 50% of the time. METR has measured few of these, so this is my guess.

I divided each model's emissions by its success rate to account for retries.

**Energy per agent task.** Published estimates for a coding-agent session vary about fifteen-fold:
- Simon Couch put a median Claude Code session at about 41 Wh, while Zeke Hausfather's median session was about 600 Wh.
- Projet Celsius estimates an hour of a coding agent at 670 Wh, or 310 gCO₂e.

For frontier models I used a central figure of 250 Wh per task (range 40–600). For flash models I used about 25 Wh, assuming roughly a tenth of the energy per token.

**Other assumptions.**
- Electricity carbon intensity: 0.4 kg CO₂e per kWh.
- Making the hardware adds about 13%. Mistral's lifecycle study attributes 11% of emissions to hardware manufacturing against 85.5% to training and running the model.

## Results (g CO₂e per one-hour task)

| | Central | Range |
|---|---|---|
| **Frontier agent, running cost only** | ~140 | 25–400 |
| **Frontier agent, including its share of training** | ~210 | 30–800 |
| **Flash agent, running cost only** | ~23 | 6–70 |
| **Flash agent, including its share of training** | ~30 | 8–110 |
| **Human, own computer only** (about 100 W at the UK grid's ~0.18 kg/kWh) | ~20 | 10–40 |
| **Human, computer plus office and commute** | ~500 | 200–1,000 |
| **Human, whole footprint per hour of life** (7 t per year ÷ 8,760 h) | ~800 | 500–1,700* |
| **Human, whole footprint per waking hour** (÷ ~5,840 h) | ~1,200 | 800–2,600* |
| **Human, whole footprint per working hour** (÷ ~1,700 h) | ~4,100 | 2,800–8,800* |

*The ranges run from the global average (about 4.7 t per year) through the UK (about 7 t) to the US (about 15 t).

## How the two variants you asked for were handled

**Training emissions spread over the model's life.** Training is a one-off cost that gets shared out over every task a model does while it's in use. Two published reference points:
- Mistral Large 2: 20.4 kilotons of CO₂e, covering training plus 18 months of use.
- Meta reported about 9 kt for Llama 3.1 405B.

I assumed a frontier model built in 2025–26 emits about 50 kt in training. Spread over about a billion hour-equivalent tasks in a year of use, that adds roughly 50 g per task. Put another way, it multiplies the running cost by about 1.5, assuming training is a third of the model's lifetime emissions (plausible range 1.1–2×). Flash models cost much less to train and handle far more requests, so I applied about 1.3×.

If you instead charge a task with the model's entire training run, the number per task becomes meaningless. That framing only makes sense for a model that hardly gets used.

**Sleep and time off.** The three "whole footprint" rows are this variant. A person's footprint runs around the clock, but they only work about 1,700 hours a year. Spreading the footprint over every hour of their life gives about 0.8 kg per hour. Leaving out sleep gives 1.2 kg. Spreading it over working hours only gives about 4.1 kg, which is five times the per-hour-of-life figure.

## What I take from it

1. **Whether you count a person's whole footprint is the biggest decision here.** The person exists and emits whether or not an agent does their work. Their footprint only counts as saved if the work replaces their job and their consumption actually falls. On a marginal basis (their computer alone), a human is about 7–10 times cleaner than a frontier agent and similar to a flash agent.
2. **Agents still need people to check their work.** If a human spends 15 minutes reviewing each agent task, that adds about 1 kg on the whole-footprint-per-working-hour basis. That swamps the agent's own 0.03–0.2 kg. A realistic hybrid workflow therefore saves about 4 times, not 20–150 times.
3. **Flash models work out cheapest per task even after retries,** as long as the task is within what they can reliably do. On harder tasks their failure rate climbs quickly, and the advantage shrinks or reverses.
4. **The AI figures are uncertain.** Per-session energy estimates differ about fifteen-fold, and most labs publish nothing. Treat the agent rows as accurate to within a factor of 3 or more.

I can turn this into a doc, or into a spreadsheet where you can change the assumptions (grid intensity, success rates, footprint per person, review time) and see the effect.

<div class="human-question">

Try to plot the curve of the decrease of the energetic cost of performing this standardised unit of work over the last two years by frontier models. What kind of functional form would you fit to this curve?

</div>

By my estimate, the energy for a frontier model to complete the one-hour task fell about 24-fold in two years, from roughly 6.4 kWh in November 2024 to about 270 Wh now. The curve falls steeply at first and then levels into a slower, steady decline. One caveat first: nobody has measured this series. I built it from two published trends and pinned the end of it to the current per-session estimates from last time.

<div fluid-layers="energy.historyChart"></div>

## How the curve is built

**Energy per attempt.** For a fixed level of capability, inference costs have been falling fast:
- 5–10× a year for frontier models across benchmarks.
- About 13× a year, according to Epoch's September 2026 report.

Those are price figures, and prices also fall because of competition and margins, not just efficiency. Epoch estimates that algorithmic efficiency on its own improves about 3× a year. I used 3× a year for energy, which is conservative. Taking the current frontier figure of about 250 Wh and working backwards at that rate gives about 2.25 kWh per attempt in late 2024.

**Success rate.** Two years ago, a one-hour task was beyond what frontier models could reliably do. I worked out each date's success rate from METR's time-horizon figures:
- About 0.5 hours in late 2024 (my approximate reading of the older measurements).
- About 4.8 hours for Opus 4.5 in late 2025 (my recollection of METR's figure).
- About 14.5 hours for Opus 4.6 in early 2026.

To turn a horizon into a success rate on a one-hour task, I used a logistic curve calibrated so that the 80% horizon is about 4–10× shorter than the 50% one, and capped success at about 93%. That puts success on the one-hour task at about 35% in late 2024, 80% in late 2025, and roughly 93% since early 2026. Dividing energy per attempt by the success rate gives energy per successful task.

## The functional form I'd fit

Both parts of the curve are exponential in time:
- Energy per attempt falls as e^(−kt).
- The success penalty, roughly 1 + (T/H)^β, where T is the task length and H the model's time horizon, shrinks as e^(−βgt), because the horizon grows as H₀e^(gt).

Multiplied together, they give a **sum of two exponentials plus a floor**:

**E(t) = E_floor + A·e^(−k·t) + B·e^(−(k + βg)·t)**

- **Fast phase:** while the task is still at the edge of what models can do, success improves and efficiency improves at the same time. The combined rate is k + βg. With k ≈ ln 3 a year, g ≈ ln 10 a year and β ≈ 0.9, that is about a 25-fold fall per year.
- **Slow phase:** once success saturates, only efficiency gains are left, at about 3–5× a year. Epoch sees the same pattern in prices: costs fall hardest right after a capability reaches the frontier, about 66% per quarter, and slow to about 32% per quarter two years later.
- **Floor:** some minimum number of tokens and joules is needed for any given task, so the decline has to level off eventually. Two years of data don't constrain that floor at all.

The key parameter is the time when the model's horizon passed the task length. Harder tasks follow the same shape, just shifted later. That is why "a standardised unit of work" gets cheaper in steps when you measure it in Wh.

If you just want something simple, a single exponential fitted to the last year (about 3.5× a year) is fine for short-range projection. It will understate the early fall, and if you project it forward it will eventually overshoot any physical floor.

**Caveats:**
- This counts energy only. Grid carbon intensity has also been falling: Google reported a 33× fall in energy and a 44× fall in carbon per prompt over one year, so emissions per task are falling somewhat faster than energy.
- The early points depend heavily on assumptions about failures. If failed attempts are cut short, they cost less, and the left-hand end of the curve drops.

<div class="human-question">

Draw the graph again, with a dashed line showing the "human footprint per hour of life" central estimate, and then also add the two curves for flash models, and then finally extrapolate out with dashed lines, out to a point where on the current trajectory one could expect the unit cost of frontier models to reach the current unit cost of flash models.

</div>

<div fluid-layers="energy.extrapolatedChart" ></div>

Here's the redrawn chart. The human line is the "per hour of life" footprint (about 800 g CO₂e per hour) converted to the same units: at 0.4 kg per kWh, that's about 2,000 Wh-equivalent.

On the current trajectory, frontier models reach today's flash cost of about 50 Wh per task around **mid-2028**, roughly 18 months from now. Once a frontier model almost always succeeds at the task, the only thing still lowering its cost is efficiency, at about 3× a year. Getting from 270 Wh to 50 Wh is a 5.4-fold drop, and ln 5.4 / ln 3 ≈ 1.5 years.

**How I built the flash curves:**
- **Energy per attempt** is about a tenth of frontier and falls at the same 3× a year, consistent with the 25 Wh used before.
- **Success rate** comes from assuming flash models have about 1/16 of the frontier time horizon, i.e. about one hour today. On that basis they succeeded at a one-hour task under 5% of the time in late 2024 and about 50% now. METR has measured few flash models, so this is the shakiest assumption in the chart. It explains why the flash per-success curve starts so high and falls so steeply.
- **Extrapolation** assumes flash success climbs to about 93% over the next year. That puts the flash curve in its fast-falling phase now, as frontier was a year ago, so the gap widens before the two settle into parallel lines.

**What the chart shows:**
- Frontier fell below the human line in early 2025 and flash about a quarter later. Both now sit 7–40 times below it.
- Late 2024 is the one period where the bi-exponential shape is clearly visible for both model classes.
- Both extrapolations ignore any floor, and they assume the 3× efficiency trend holds. If it's actually nearer Epoch's 5–13× price trend, the crossover comes in mid-to-late 2027.


</div>