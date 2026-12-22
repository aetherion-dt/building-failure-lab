# Building Failure Lab

[Ventilation fault replay](https://labs.atrn.ai/demo/building-failure-lab/?lang=en) · Choose **Timeline**, set the fan and duct delays, then play the first 90 minutes. Compare the highest room CO₂ at each minute with a working or failed standby fan. The dot follows the selected simulated path.

![Standby fan responses and room concentrations](docs/response.png)

### Outdoor PM₂.₅ and ventilation restart

[Open the experiment guide](air-replay/README.md#outdoor-observations-and-restart-rules) to compare one, two or three normal hourly updates before a simulated restart. The example uses Singapore outdoor observations with clearly marked synthetic interruptions. The indoor response is modeled.

### Indoor air quality

Open [TalTech sensor replay](https://labs.atrn.ai/demo/building-failure-lab/air-replay/#week) to compare seven days of indoor measurements. [Data sources and gaps](air-replay/SOURCES.md).

[Kitchen hood delay simulator](https://labs.atrn.ai/demo/building-failure-lab/air-replay/) · [Air replay model and tests](air-replay/)

![Particle concentration under two hood start times](air-replay/docs/guided.png)

Trace a 60-minute release and recovery scenario. In the school kitchen, compare immediate extraction with a delayed start while holding ventilation and the source constant. The model is intended for exploring assumptions, not exposure or safety assessment.

[**Try the demo ↗**](https://labs.atrn.ai/demo/building-failure-lab/) · [English guide](https://labs.atrn.ai/building-failure-lab/) · [한국어](https://labs.atrn.ai/ko/building-failure-lab/) · [日本語](https://labs.atrn.ai/ja/building-failure-lab/)

**When both ventilation fans fail, which rooms can one standby fan protect, and when will ventilation return to every room?**

This offline HVAC fault simulator lets building engineers and researchers trace a shared intake through two branches to six rooms with 72 occupants. Compare standby fan success and failure side by side, then replay the gap between equipment repair and air reaching each room. The simulation tracks room CO₂ and cumulative fan energy throughout recovery.

**Synthetic scenario.** All equipment, room and occupancy inputs are simulated.

![Minute 49 of the ventilation simulation. The standby fan supplies North in blue. Dashed orange ducts show Lab, Office and Gallery still offline on South, with 32 occupants affected.](docs/standby-recovery.png)

**One minute before full recovery.** The South fan started moving air at minute 48. At minute 49, Office still has the highest CO₂ concentration (1,826 ppm). Air reaches South at minute 50, when Office reaches 1,856 ppm. Restoring airflow takes the affected count to zero immediately, while CO₂ takes time to fall.

## [Ventilation across 100 floors](https://labs.atrn.ai/demo/building-failure-lab/campus/campus.html)

Find an air handling unit, simulate recovery and inspect the affected zones. The model illustrates operational dependencies and cannot certify indoor air quality.

This interactive example uses simulated operations. It sends no commands to building equipment. · 100층 환기 장애 대응

[![Ventilation across 100 floors](docs/campus.jpg)](https://labs.atrn.ai/demo/building-failure-lab/campus/campus.html)

## Quick start

Open [index.html](index.html) in a browser with scripting enabled. Keep [building.js](building.js) and [model.js](model.js) beside it. The demo needs no server, build step or network connection.

- **Instant transfer** compares a fixed duration with and without standby coverage.
- **Timeline** replays the outage and repair. To reproduce the image, keep both branches selected, choose **Start succeeds**, set **Fan start** to 3 minutes and **Duct transit** to 2 minutes, then drag the timeline to minute 49.

## Compare standby fan outcomes

1. Reload to start with North and South selected at 60 minutes. Choose **Start succeeds** and check the highlighted column and the branch marked **ON SPARE**.
2. Choose **Start fails** without changing the faults or duration. Compare the two columns against the 60-minute results below. The healthy column uses the same duration.
3. Choose **Restore supply**. At 60 minutes, expect zero affected people, a highest room concentration of 1,180 ppm and total fan energy of 1.4875 kWh.

Select any combination of equipment and room terminals to explore other failures. In **Instant transfer**, all selected faults and the chosen transfer outcome apply from the beginning of the interval. Restore supply clears all faults without simulating a recovery period.

### How the shared fan routes air

The initial scenario trips North and South together. One standby fan can serve one failed branch immediately at normal flow, with fixed North priority regardless of selection order. It uses the same intake and specific fan power. The other branch stays offline. An upstream intake outage blocks both paths. A failed terminal stays disconnected even if its branch recovers. The two columns agree when transfer is blocked or unnecessary.

At 60 minutes with both branches tripped, compare these synthetic outcomes.

| Start | Offline rooms | People affected | Peak CO₂ (ppm) | Fan kWh | Idle subset (kWh) |
| --- | --- | ---: | ---: | ---: | ---: |
| Success | Lab, Office, Gallery | 32 | 2220 | 0.6750 | 0.1500 |
| Failure | All six | 72 | 2820 | 0 | 0 |

To test a downstream failure, deselect South and trip Forum. A successful transfer restores Studio and Archive while Forum remains offline. Peak CO₂ remains 2820 ppm in both cases, even though the affected population drops from 40 to 24.

### Isolate a single fault

At 60 minutes, restore supply, select North and choose Start fails. Studio, Forum and Archive lose ventilation. The affected population is 16 + 24 + 0 = 40. Forum reaches 2,820 ppm. Selecting Archive alone interrupts one room with zero occupants.

| Fault | Rooms offline | People affected | Highest final CO₂ (ppm) | Idle fan energy (kWh) |
| --- | ---: | ---: | ---: | ---: |
| None | 0 | 0 | 1180 | 0.525 |
| North | 3 | 40 | 2820 | 0.375 |
| Intake | 6 | 72 | 2820 | 0 |

## Replay a fault and recovery

1. Reload, keep North and South selected and choose **Timeline**. Press **Play** to advance one simulated minute every 0.4 seconds. Pause, scrub or jump to an event. Changing a fault edits the entire scenario and pauses playback.
2. At minute 10, both primary fans trip. Follow the dashed orange ducts to the six disconnected rooms. At minute 20, compare **Start succeeds** with **Start fails**. Blue shows standby service and green shows primary service. Use **View angle** to adjust the oblique projection. The two floors represent branches in a schematic 3D cutaway. Geometry is illustrative.
3. At minute 45 all selected faults clear together. Compare the current highest room concentration and cumulative fan energy at minutes 44, 45 and 60. Select **Instant transfer** to return to the independent duration control.

| Elapsed min | Start | People affected | Highest current CO₂ (ppm) | Cumulative fan kWh |
| ---: | --- | ---: | ---: | ---: |
| 10 | Pending | 72 | 735 | 0.2479 |
| 20 | Success | 32 | 1135 | 0.2479 |
| 44 | Success | 32 | 1676 | 0.5179 |
| 45 | Success | 0 | 1706 | 0.5292 |
| 45 | Failure | 0 | 2135 | 0.2479 |
| 60 | Success | 0 | 1344 | 0.9010 |
| 60 | Failure | 0 | 1652 | 0.6198 |

The table uses zero delay. In this preset each event changes connectivity immediately. Concentration and energy remain continuous. For each supplied interval of length Δt seconds, the model carries forward the previous concentration C using Cₑ + (C − Cₑ) exp(−kΔt), where Cₑ = 420 + S/k. During an outage it adds SΔt. Energy accumulates over each interval. The healthy column uses the same elapsed time with no faults. A repaired room can still have elevated CO₂.

## Measure recovery delay

In **Timeline**, set **Fan start** and **Duct transit** independently from 0 to 10 whole minutes. Both default to zero. The arrival buttons jump to the first standby delivery and the first time all affected rooms regain supply. An unavailable event is marked N/A. The instant comparison ignores these settings.

With both branches tripped, choose **Start succeeds**, 3 minutes for startup and 2 minutes for transit. The standby command at minute 20 starts powered airflow at 23. North receives air at 25. Repair at 45 starts the remaining fan, which reaches operating flow at 48. South receives air at 50. The standby keeps North supplied through handback.

| Minute | People without supply | Highest current CO₂ (ppm) | Fan kWh |
| ---: | ---: | ---: | ---: |
| 24 | 72 | 1295 | 0.2592 |
| 25 | 32 | 1335 | 0.2704 |
| 49 | 32 | 1826 | 0.5540 |
| 50 | 0 | 1856 | 0.5788 |

The diagram tracks delivered air. Energy starts accumulating at operating flow, including duct transit, with no startup energy charge. Room CO₂ follows the unsupplied equation until air arrives. A failed standby delivers no air. A terminal-only interruption requires transit without fan restart. When several interrupted paths remain at repair, they share one recovery time including a startup wait if any branch is down. Delays apply only to resumption of service. Supply loss is immediate.

## Reproduce early primary recovery

This model-only example checks that primary and standby airflow are counted only once. Both branches trip at minute 10. The standby command at minute 20 would normally produce airflow at minute 25. Instead, both primary fans reach operating flow at minute 23, cancelling the pending standby start. With two minutes of duct transit, room supply returns at minute 25.

Run this command from the repository root with Node.js installed.

```sh
node -e "const {timeline}=require('./model'); for (const t of [24,25,27]) { const r=timeline(['North','South'],t,true,5,2,23); console.log(t,r.people,Math.round(r.peak),r.energy.toFixed(4),r.status) }"
```

| Minute | People without supply | Highest CO₂ (ppm) | Fan kWh | Standby |
| ---: | ---: | ---: | ---: | --- |
| 24 | 72 | 1295 | 0.2727 | Idle |
| 25 | 0 | 1335 | 0.2975 | Idle |
| 27 | 0 | 1324 | 0.3471 | Idle |

The sixth argument is the minute when both primary fans are ready. It must fall between the standby command and completion of startup, inclusive. The primary fans take priority in a tie. At minute 27, the cancelled standby would have delivered air. The increase in energy since minute 25 is consistent with a single full-load fan power draw of 1.4875 kW for two minutes.

## Local verification

### Model tests

Run from the repository root with Node.js (tested with 25.4.0). These checks use built-in modules only.

```sh
node test.js
```

### Optional browser tests

The UI tests use Playwright and the installed Chrome stable channel. With Node.js and npm available, install the test dependency locally. The installation requires network access unless already cached.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
```

If Chrome stable is missing, run `npx playwright install chrome` first. This installs a system browser and may require administrator privileges. Skip this step if the browser is already installed. Then run the interface checks.

```sh
node ui-test.js
```

### Verification results

| Check | Observed result | Coverage |
| --- | --- | --- |
| Baseline and single faults | 10 states passed | Room sets, affected population, selected concentration and energy calculations, invalid inputs |
| Compound faults | 1,024 cases passed | All 512 fault subsets under two start outcomes at 60 minutes, checked against a separate branch truth table and fixed room expectations |
| Early primary recovery | Four timings passed | At minutes 20, 23, 24.999 and 25, check cancellation, room supply, energy and Forum CO₂ |
| Browser interaction | Four widths passed | 320, 390, 768 and 1280 pixels at 844 pixels high |

Delay checks sample both sides of startup and arrival boundaries for both outcomes and nine delay pairs, including zero and maximum settings. Browser checks also verify the four delayed checkpoints above.

Timeline checks cover eight numeric checkpoints, continuity at three event boundaries, a blocked intake and a failed terminal. At each viewport, browser tests compare both outcomes at minutes 0, 10, 20, 44, 45, 60 and 90 with the model. They check the summary, selected table values, standby status and all six room concentrations in both views. Playback, pause and return to instant mode are also exercised.

The suite also tests touch selection, intake loss, reset and duration changes, checks five displayed metrics and detects horizontal overflow and page errors. Mobile widths use emulation. Physical devices and other browser engines remain untested.

## Ventilation and CO₂ model

- model.js lists each room, fixed occupants and volume in cubic metres. Intake supplies North and South. Each branch supplies three terminals. A branch node shows delivered service, including standby coverage. A thick border marks the failed primary. Only occupants of disconnected rooms count as affected.
- Each room starts at outdoor concentration (420 ppm). Each person emits 0.005 litres of CO₂ per second. For volume V and population N, the source S is 5N/V ppm per second. With air exchange rate k = 3/3600 per second and elapsed seconds t, concentration is 420 + S(1 − exp(−kt))/k. With no supply it is 420 + St.
- Total fan energy sums specific fan power times powered airflow times hours, including air in transit. Idle energy sums 1.5 × kV × hours for powered flows to empty rooms, assuming 1.5 kW per cubic metre per second and no required empty-room ventilation. Reduced consumption during failure includes lost service.

## Interpretation and limits

Peak CO₂ is the largest room value at the end of the interval. Affected population counts loss of supply only. It does not measure exposure or health risk. Idle energy is already included in total fan energy. Zero energy during a complete outage means ventilation has stopped.

The model assumes ideal mixing and simultaneous faults. It omits leakage, recirculation, independent intake paths, startup energy and thermal loads. The browser uses fixed fault, start command and repair times. Adjustable delays approximate startup and air transport. The model omits gradual fan acceleration, variable duct velocities and staged repairs. The two start outcomes have no assigned probabilities. The checks establish agreement with synthetic expectations only. The building fault model uses no field measurements. The separate outdoor replay uses attributed public observations. Use the simulator for scenario exploration only.

## License

[MIT License](LICENSE) · Copyright 2026 Aetherion.
