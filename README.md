# Building Failure Lab

[Compare three recorded CO₂ series](https://labs.atrn.ai/demo/building-failure-lab/air-replay/?lang=en#week). Move between the widest spread, its fastest increase and a gap in the separate PM₂.₅ record. See [the replay notes](air-replay/README.md#find-simultaneous-differences-and-gaps) for the timeline controls and limits on interpreting sensor placement.

[Play the ventilation outage](https://labs.atrn.ai/demo/building-failure-lab/?lang=en) and watch the north branch regain air at minute 25. Select a room to see its CO₂ trace, or compare the affected population and cumulative fan energy for both start outcomes. Drag either the chart or the timeline to inspect the same instant across all six rooms.

[Jump to the duct delay](https://labs.atrn.ai/demo/building-failure-lab/?lang=en&t=24). At minute 24 the north branch is halfway through its two-minute travel delay. The arrows and the progress bar show elapsed transit time. Delivered flow remains zero until minute 25. Compare the diagram with the 3D view, then switch the spare fan to a failed start at the same instant. Optional sound cues mark changes in supply.

![Standby fan responses and room concentrations](docs/response.png)

**Watch in 30 seconds:** [One standby fan, six rooms: what if it fails to start?](https://www.youtube.com/shorts/XKHHHAfptUQ) · [한국어](https://www.youtube.com/shorts/_fBqj8Xe1fo) · [日本語](https://www.youtube.com/shorts/U_6obY1cX6E)

### How much difference can a sensor position make?

[Replay three classroom windows](https://labs.atrn.ai/demo/building-failure-lab/air-replay/classroom/?lang=en) · [Compare three devices over a week](https://labs.atrn.ai/demo/building-failure-lab/air-replay/?record=2025-03-22&slot=36&metric=0&lang=en#week) · [Data and limits](air-replay/SOURCES.md)

![Three classroom readings in a schematic room](docs/record-classroom.jpg)

In classroom C on 10 March 2022, the sensor at zone 2 fell from **1,630 to 1,033 ppm** between 10:43 and 10:53. At zone 5 the reading fell from **1,462 to 1,433 ppm**. Select each marker and replay the same ten minutes. The 3D room locates the reported zones approximately. The sensor readings alone do not establish why the changes differed.

[한국어 · 교실 환기 기록](https://labs.atrn.ai/demo/building-failure-lab/air-replay/classroom/?lang=ko) · [日本語 · 教室の換気記録](https://labs.atrn.ai/demo/building-failure-lab/air-replay/classroom/?lang=ja)

[![Three sensors on 22 March](docs/record-sensors.jpg)](https://labs.atrn.ai/demo/building-failure-lab/air-replay/?lang=en&record=2025-03-22&slot=36&metric=0#week)

### Outdoor PM₂.₅ and ventilation restart

[Open the experiment guide](air-replay/README.md#outdoor-observations-and-restart-rules) to compare one, two or three normal hourly updates before a simulated restart. The example uses Singapore outdoor observations with clearly marked synthetic interruptions. The indoor response is modeled.

### Indoor air quality

Open [TalTech sensor replay](https://labs.atrn.ai/demo/building-failure-lab/air-replay/#week) to compare seven days of indoor measurements. [Data sources and gaps](air-replay/SOURCES.md).

[Kitchen hood delay simulator](https://labs.atrn.ai/demo/building-failure-lab/air-replay/) · [Air replay model and tests](air-replay/)

At minute 35 in the [kitchen replay](https://labs.atrn.ai/demo/building-failure-lab/air-replay/?lang=en&t=35&delay=5), isolate the hood or room path beneath the scene. With a five-minute start delay, the model partitions 450 mg into 270 mg captured and 180 mg entering the room. The latter is cumulative before removal by ventilation and settling. Switch between 2D and 3D to follow the same path.

![Particle concentration under two hood start times](air-replay/docs/guided.png)

Trace a 60-minute release and recovery scenario. In the school kitchen, compare immediate extraction with a delayed start while holding ventilation and the source constant. The model is intended for exploring assumptions, not exposure or safety assessment.

[**Try the demo ↗**](https://labs.atrn.ai/demo/building-failure-lab/) · [English guide](https://labs.atrn.ai/building-failure-lab/) · [한국어](https://labs.atrn.ai/ko/building-failure-lab/) · [日本語](https://labs.atrn.ai/ja/building-failure-lab/)

**When both ventilation fans fail, which rooms can one standby fan protect, and when will ventilation return to every room?**

This offline HVAC fault simulator lets building engineers and researchers trace a shared intake through two branches to six rooms with 72 occupants. Compare standby fan success and failure side by side, then replay the gap between equipment repair and air reaching each room. The simulation tracks room CO₂ and cumulative fan energy throughout recovery.

**Synthetic scenario.** All equipment, room and occupancy inputs are simulated.

Drag the **3D** view to rotate around the building. Right-drag to pan, use the wheel to zoom and select **Reset** to restore the original camera. Use one finger to rotate and two to pan or pinch. The camera starts in perspective. Orthographic projection keeps parallel edges parallel. Keyboard controls include arrows, Shift with arrows, plus, minus and Home. Select **Forum** at minute 31 and compare 1,305 ppm with the standby fan running against 1,575 ppm if it fails to start. Switch to **Diagram** to trace the ducts without losing the room, time or fan settings. The schematic opens automatically if WebGL is unavailable. The 3D layout is illustrative and uses no surveyed building geometry.

![Minute 49 of the ventilation simulation. The standby fan supplies North in blue. Lab and Office on the stopped South branch are orange, with 32 people still without outdoor air.](docs/standby-recovery.png)

**One minute before full recovery.** The South fan started moving air at minute 48. At minute 49, Office still has the highest CO₂ concentration (1,826 ppm). Air reaches South at minute 50, when Office reaches 1,856 ppm. Restoring airflow takes the affected count to zero immediately, while CO₂ takes time to fall.

## [Ventilation across 100 floors](https://labs.atrn.ai/demo/building-failure-lab/campus/campus.html)

**Six of 75 air handlers have failed. Which one should be checked first, and what does a repair change?**

The list ranks the faults by the people in zones that would pass 1,000 ppm CO₂ within 15 minutes. Select one to see its four floors, zone by zone, and press **Try the repair**. Repairing Building B, floors 1–4 lowers the open faults from 6 to 5, the affected zones from 144 to 120 and the average CO₂ there from 1,084 to 774 ppm. One unit has no current readings, so it is marked with a question mark instead of a rank.

`?unit=C-AHU-36` opens the page on that air handler. The search field takes codes and plain words such as `C 48 18`.

**Synthetic data.** Headcounts and readings are generated by a fixed rule. The page sends no commands to building equipment. 1,000 ppm is a comparison line for the order, not a health limit.

[![Six ranked faults on the left. On the right, Building B, floors 1–4 after a trial repair, with 14 zones back under 1,000 ppm.](docs/campus.jpg)](https://labs.atrn.ai/demo/building-failure-lab/campus/campus.html)

## Quick start

Open [index.html](https://labs.atrn.ai/demo/building-failure-lab/?lang=en) with scripting enabled. Keep [model.js](model.js), [building.js](building.js), [stage.js](stage.js), [response.js](response.js), [orbit.js](orbit.js), [scene.js](scene.js), [pages.js](pages.js), [ventilation.js](ventilation.js), [ventilation.css](ventilation.css) and [lists.css](lists.css) alongside it. The demo runs offline. It follows your browser language for English, Korean and Japanese. Append `?lang=en`, `?lang=ko` or `?lang=ja` to choose one.

- **Fixed run** compares a fixed duration with and without standby coverage. Append `?mode=instant` to open this view directly.
- **Timeline** opens at minute 5, before the outage. Keep both branches selected, advance to minute 49 and choose **People affected** to reproduce the recovery view. The moon icon switches to the dark palette without changing simulation time.

The address keeps the case. A reload, another language or a copied link opens it again. Values left out are the usual ones.

| Page | Parameters |
| --- | --- |
| `index.html` | `faults` as North, South, Intake or room names, or `none` · `start=fail` · `fan`, `duct` 0–10 minutes · `t` 0–90 · `mode=instant` with `hold` 15–180 · `room` · `measure` people, energy |
| `air-replay/index.html` | `delay` 0–25 minutes · `hood=off` · `fan=off` · `t` 0–60 · `view` flat, bim |
| `air-replay/outdoor.html` | `data` archive, example · `rate` 0.3, 3 · `confirm=3` · `hour` 0–22 |

The request and 100-floor pages start over on reload.

## Compare standby fan outcomes

1. Select **Fixed run** with North and South selected and the duration at 60 minutes. Choose **Fan starts**. Expand **Compare against normal operation** to see the highlighted column. North uses the spare.
2. Choose **Start fails** without changing the faults or duration. Compare the two columns against the 60-minute results below. The healthy column uses the same duration.
3. Choose **Faults** and then **Clear faults**. At 60 minutes, expect zero affected people, a highest room concentration of 1,180 ppm and total fan energy of 1.4875 kWh.

Open **Faults** or **Change faults on the supply network** and select any combination of equipment and room terminals to explore other failures. In **Fixed run**, all selected faults and the chosen transfer outcome apply from the beginning of the interval. Clear faults clears all faults without simulating a recovery period.

### How the shared fan routes air

The initial scenario trips North and South together. One standby fan can serve one failed branch at normal flow after startup and duct transit in Timeline, or immediately in Fixed run, with fixed North priority regardless of selection order. It uses the same intake and specific fan power. The other branch stays offline. An upstream intake outage blocks both paths. A failed terminal stays disconnected even if its branch recovers. The two columns agree when transfer is blocked or unnecessary.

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

1. Choose **Timeline** and select **Start** to return to minute 0. Press **Play**. At 1×, one second advances one simulated minute. Choose 3× or 6× to speed up. Scrubbing or changing a fault pauses playback.
2. At minute 10, both primary fans trip. Follow the dashed orange ducts. At minute 20 the controller requests the spare. Compare **Fan starts** and **Start fails** at minute 25. Blue shows standby service and green shows primary service. Adjust **Angle** to rotate the schematic projection. The decks represent simulated branches with illustrative geometry.
3. Repair begins at minute 45. With the default delays, air reaches the last three rooms at minute 50. Select **Office** to compare concentrations before and after supply returns. Switch to **Fixed run** for the independent duration control.

To reproduce the table below, open **Faults** and set both delay sliders to zero.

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

The timeline shows the number of people receiving air, delivered volume per hour, cumulative fan energy and the highest CO₂ reading across the six rooms. Select the next event to advance to its timestamp. The solid trace shows elapsed simulation time and the dashed line shows the rest of the selected run.

Pausing holds the simulated clock. Operating fan symbols and duct tracers still indicate which branches are active. A blue rotor represents the shared standby supply. At minute 23 the spare is moving air into the duct, but delivery to the north rooms starts at minute 25. The model uses a fixed duct delay. Animation speed is illustrative. Reduced motion disables continuous movement.

## Measure recovery delay

Under **Faults**, set **Fan start delay** and **Duct transit** independently from 0 to 10 whole minutes. The defaults are 3 and 2 minutes. **Spare air** and **All supplied** jump to the first standby delivery and full restoration. Unavailable events are disabled. Fixed runs ignore these delays.

With both branches tripped, choose **Fan starts**, 3 minutes for startup and 2 minutes for transit. The standby command at minute 20 starts powered airflow at 23. North receives air at 25. Repair at 45 starts the remaining fan, which reaches operating flow at 48. South receives air at 50. The standby keeps North supplied through handback.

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
node language-test.js
node difference-test.js
node fields-test.js
node campus/campus-test.js
```

### Verification results

| Check | Observed result | Coverage |
| --- | --- | --- |
| Baseline and single faults | 10 states passed | Room sets, affected population, selected concentration and energy calculations, invalid inputs |
| Compound faults | 1,024 cases passed | All 512 fault subsets under two start outcomes at 60 minutes, checked against a separate branch truth table and fixed room expectations |
| Early primary recovery | Four timings passed | At minutes 20, 23, 24.999 and 25, check cancellation, room supply, energy and Forum CO₂ |
| Browser interaction | Four widths passed | 320, 390, 768 and 1280 pixels at 844 pixels high |
| Address and touch | Four widths passed | A reload and another language open the same case, unusable values fall back, a vertical swipe over the drawing scrolls the page and a sideways one turns the view |
| Printed differences | Seven screens passed | Every difference equals a subtraction of the rounded values printed next to it |
| Fields and lists | Eight views passed | At 320, 390 and 1440 px every drop-down list has the height of the buttons beside it, and no field on a touch phone uses text under 16 px |
| 100-floor page | Seven widths passed | Fault order against a separate closed form, counts before and after a trial repair, links, keyboard and search. Nothing moves on a press and every value stays inside its cell |

Delay checks sample both sides of startup and arrival boundaries for both outcomes and nine delay pairs, including zero and maximum settings. Browser checks also verify the four delayed checkpoints above.

Timeline checks cover eight numeric checkpoints, continuity at three event boundaries, a blocked intake and a failed terminal. At each viewport, browser tests compare both outcomes at minutes 0, 10, 20, 23, 24, 25, 32, 44, 45, 48, 49, 50, 60 and 90 with the model. They check the summary, selected table values, standby status and all six room concentrations in both views. Playback, pause and return to a fixed run are also exercised.

The suite also tests touch selection, intake loss, reset and duration changes, checks five displayed metrics and detects horizontal overflow and page errors. Mobile widths use emulation. These checks use browser emulation. They do not exercise physical devices.

## Ventilation and CO₂ model

- model.js lists each room, fixed occupants and volume in cubic metres. Intake supplies North and South. Each branch supplies three terminals. A branch node shows delivered service, including standby coverage. A tinted button on the supply network marks a selected fault. Only occupants of disconnected rooms count as affected.
- Each room starts at outdoor concentration (420 ppm). Each person emits 0.005 litres of CO₂ per second. For volume V and population N, the source S is 5N/V ppm per second. With air exchange rate k = 3/3600 per second and elapsed seconds t, concentration is 420 + S(1 − exp(−kt))/k. With no supply it is 420 + St.
- Total fan energy sums specific fan power times powered airflow times hours, including air in transit. Idle energy sums 1.5 × kV × hours for powered flows to empty rooms, assuming 1.5 kW per cubic metre per second and no required empty-room ventilation. Reduced consumption during failure includes lost service.

## Interpretation and limits

Peak CO₂ is the largest room value at the end of the interval. Affected population counts loss of supply only. It does not measure exposure or health risk. Idle energy is already included in total fan energy. Zero energy during a complete outage means ventilation has stopped.

The model assumes ideal mixing and simultaneous faults. It omits leakage, recirculation, independent intake paths, startup energy and thermal loads. The browser uses fixed fault, start command and repair times. Adjustable delays approximate startup and air transport. The model omits gradual fan acceleration, variable duct velocities and staged repairs. The two start outcomes have no assigned probabilities. The checks establish agreement with synthetic expectations only. The building fault model uses no field measurements. The separate outdoor replay uses attributed public observations. Use the simulator for scenario exploration only.

## License

[MIT License](LICENSE) · Copyright 2026 Aetherion.
