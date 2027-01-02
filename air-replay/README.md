# Air quality replay

[Browser demo](https://labs.atrn.ai/demo/building-failure-lab/air-replay/) · [Model](air.js) · [Checks](test.js)

### Follow a reading through the room

Open [the classroom viewer](https://labs.atrn.ai/demo/building-failure-lab/air-replay/classroom/?lang=en) and select classroom C. Compare zones 2 and 5 at 10:43 and 10:53. Switch between the interactive room and the plan without changing the sample. Only the selected sensors are measurements. The room shape and the field between sensors are schematic.

![Different CO₂ histories over the same ten minutes](../docs/record-classroom.jpg)

In the separate [weekly replay](https://labs.atrn.ai/demo/building-failure-lab/air-replay/?record=2025-03-22&slot=36&metric=0&lang=en#week), choose 22 March and compare 08:00 to 09:00. One device rose by 945 ppm while the others rose by 66 and 24 ppm. These are three distinct instruments at a different site. Their exact room assignments are unknown.

![Three device trends aligned to a common clock](../docs/record-sensors.jpg)

See [data attribution](SOURCES.md) for the two independent sources.

### Where do the particles go?

[Trace the two air paths](https://labs.atrn.ai/demo/building-failure-lab/air-replay/?lang=en#flow). Move between minutes 14 and 15 in the kitchen scenario. The source emits 18 mg/min from minute 10 up to minute 35. With a five-minute delay the hood starts at minute 15 and captures 13.5 mg/min. The remaining 4.5 mg/min enters the room.

In **3D kitchen**, tap **Flow cutaway** or focus it and press Enter. Rotate the open hood and fan wall to inspect both routes. At minute 14 the hood captures 0 mg/min and 18 mg/min enters the room. At minute 15 those rates become 13.5 and 4.5 mg/min. At minute 35 both stop, while the fan can still remove excess particles. Turning it off leaves passive exchange. The third rate is net removal relative to outdoor air.

<img src="docs/hood-cutaway.png" width="1000" alt="Capture at the hood, escape into the room and the exhaust path at minute 18">

**Jump to the largest entry gap.** In [2D analysis](https://labs.atrn.ai/demo/building-failure-lab/air-replay/?lang=en&delay=5&t=24#flow) or the 3D flow cutaway, select **Max entry gap**. Playback pauses at the first minute when the extra cumulative mass entering the room reaches its maximum. The highlighted vertical segment connects the two PM₂.₅ curves in µg/m³. The button reports cumulative entry in mg, a different quantity.

For a five-minute delay, 90 mg enters the room during minutes 10–15 versus 22.5 mg with immediate capture. The 67.5 mg difference stays constant thereafter because the entry rates match. Ventilation and deposition reduce what remains airborne. Use **Start with cooking?** to compare the same minute and restore the delay. Zero delay and a disabled hood have no delay comparison. Run `node air-flow.test.cjs` to check all 25 positive delays and `node kitchen-cut.test.cjs` for the linked controls.

**Start with cooking?** Open [2D analysis](https://labs.atrn.ai/demo/building-failure-lab/air-replay/?lang=en#flow) with a delayed hood enabled. The button below the diagram shows cumulative capture and airborne cooking particles in mg, excluding background. This works without WebGL. The same control in the 3D flow cutaway also shows exchange and deposition. Switching views preserves the selected minute and delay comparison. At minute 14, switch to an immediate start to see the hood collect particles while the dotted curve retains the original delay. Restore the delay at the same clock position. The comparison keeps the room fan, release, initial concentration and outdoor background identical. Changing the delay manually, toggling hood use or choosing a preset ends the preview. The link stores the active settings only.

At minute 15, both runs have emitted 90 mg. With the default five-minute delay, 71.9 mg of cooking particles remain airborne. Starting at minute 10 instead leaves 18.0 mg airborne, with 67.5 mg captured, 4.0 mg removed by air exchange and 0.5 mg deposited. The four bins track cooking particles only. Each value is rounded independently. Hood capture stops at the hood boundary, with no assumption about downstream discharge.

The ledger starts at zero and integrates the same one-minute linear balance without background. Combined room losses are apportioned by the exchange and deposition rate constants. This keeps passive exchange when the fan is off and excludes initial particles even when a different starting concentration is loaded. The simulation is synthetic and well mixed. The paired rows below include background, unlike the ledger.

**Compare hood settings at the same minute.** In the cutaway, tap either row to pause and switch the 3D scene without moving the clock. The first row starts the hood after the selected delay from cooking onset. The second leaves it off throughout. Both use the same initial concentration and room fan setting. The bars show cumulative capture and current airborne mass in mg, on fixed scales of 450 mg and 450 mg plus the larger of initial or background mass. The overlay instead shows instantaneous rates in mg/min.

With the default five-minute delay, both rooms contain 73.4 mg at minute 15. Capture starts then. At minute 16 the hood has caught 13.5 mg and the room contains 71.2 mg versus 84.1 mg with the hood off. Airborne mass includes background (6 µg/m³ × 240 m³ = 1.44 mg). For the default start, emitted mass equals capture plus airborne excess plus integrated net exchange and settling losses. Capture and airborne mass alone do not sum to emissions.

Blue arrows indicate ventilation. Short trails mark new releases, green for capture and orange for escape. Orange markers crossing the fan illustrate removal. Only the dispersed room dots encode concentration. Paths and speed are illustrative, with no CFD or travel-time prediction. Reduced motion freezes the paths while the clock still updates the balance. Run `node air-flow.test.cjs` for the balance and `node kitchen-cut.test.cjs` with Playwright and Chrome for touch and keyboard checks.

The green and orange strips split newly released particles between hood capture and room air. The blue strip tracks removal by air exchange relative to the cooking emission rate. With the fan off, passive exchange continues. The animation illustrates the mass balance. It does not estimate individual trajectories or filter performance. Sound cues are off by default.

![Labelled kitchen at minute 17 with the hood, cooking counter, room fan, outdoor air and particles left in the room](../docs/hood-flow.png)

Green marks particles caught by the hood. Orange marks particles that stay in the room, one dot for each 5 µg/m³. Blue marks outdoor air and the separate room fan. Dashed outlines mark the filter and discharge duct, which the model leaves out. Turning off that fan leaves passive exchange at 0.3 changes per hour. The model tracks a well-mixed room. Dot positions are schematic. The hood model ends at capture and makes no assumption about downstream filtration or discharge. Run `node air-flow.test.cjs` to reconcile the displayed rates with each one-minute model step.

The weekly CO₂ bars below the simulation use archived measurements. Select a day to inspect its intervals. A missing reading leaves the duration unobserved.

![TalTech readings in the same quarter hour across seven days](../docs/time-comparison.png)

### How long did CO₂ meet or exceed the comparison level?

[Open the archive](https://labs.atrn.ai/demo/building-failure-lab/air-replay/?lang=en#week), expand **TalTech sensor replay**, select 22 March 2025 and expand **Recorded CO₂ · intervals & recovery**. Set the comparison level to 800 ppm and select **Start**. The first qualifying 15-minute average is 997 ppm at 08:15. All 63 remaining intervals, including that one, meet or exceed the comparison level. They account for 945 minutes.

![Recorded CO₂ from 08:15 to midnight with no confirmed recovery](../docs/co2-intervals.png)

A recovery requires an immediately following reading below the comparison level. A gap or the end of the day leaves the recovery time unknown. The level is an input for exploring recorded data. It carries no health or regulatory interpretation. The separate BIM simulation does not supply these readings. Run `node --test co2-periods.test.cjs` to check all seven days.

### Comparing observations

Open the one-hour comparison to inspect four 15-minute readings on either side of a selected time. A missing interval or day boundary suppresses the difference. These recorded values have no associated repair event.

**Mark a time on the floor plan** links the graph to your own inspection notes. Select CO₂ on 22 March at 08:15. The quarter-hour mean rose from 699 to 997 ppm (+298 ppm). Choose a floor and room using the lists or tap a room on the plan, then select **Mark**. A diamond identifies the room and a triangle marks the time on the matching daily graph while the panel is open. Select a saved entry and **Replay mark** to restore its room, day, variable and time.

The floor plan reuses the [TalTech geometry](BIM-NOTICE.md). Sensor locations are unverified. A mark records where you want to inspect and does not assign a measurement to a room or change the simulation. Each room holds one mark until removed, replaced or the page reloads. Changes use adjacent readings within one day. For PM₂.₅ on 22 March, 08:00 is missing and 08:15 is zero, so no change is calculated. Run `node record-plan.test.cjs` from this directory with Playwright and Chrome installed to check both cases offline.

**Same time on other days** locates the selected reading within the distribution of the other six dates at that quarter hour. At least three valid comparison dates are required. A week of observations cannot establish a fault.

**Largest 1 h change** jumps to the end of the largest absolute net change within the selected date and highlights the hour. All five consecutive quarter-hour means must exist. The earliest tie wins. No jump is offered for flat or incomplete series. This does not diagnose a fault.

The hourly change compares two quarter-hour averages exactly one hour apart, including across midnight when available. Daily range shows the observation between that day’s recorded minimum and maximum. Gaps stay missing. Humidity changes use percentage points.

In **A week at a glance**, select any two-hour cell to jump to the highest observed quarter-hour mean. Color intensity uses the selected variable’s weekly range. Stripes indicate incomplete sampling. A cell with no samples is unavailable.

Choose **Compare dates** in the sensor replay and set a reference day. The mean difference uses only 15-minute intervals where both dates have a reading. **Largest gap** jumps to the greatest absolute difference. A missing pair is excluded. The chart uses a dashed line or hollow points for the reference. Differences in relative humidity are in percentage points.

Open **TalTech sensor replay** and select PM₂.₅ on 22 March 2025. Jump to the peak and scrub through nearby intervals. Gray bands mark missing samples. The particulate record comes from a different device than temperature, humidity and CO₂. The [archived readings](SOURCES.md) have no confirmed connection to a kitchen or a ventilation incident. The link under the chart opens the same interval in the 3D building model, where temperature and CO₂ can be used as hypothetical initial conditions.

Press **Auto demo** to explore the emission interval, extraction delay and post-release decay. The top chart compares immediate capture with the selected delay. The lower baseline plots retain the original initial conditions. Particle dots illustrate changes in a single well-mixed zone. They do not represent a computed flow field or individual exposure.

**Public reference data.** The outdoor lookup sends a request to [NEA PM2.5 via data.gov.sg](https://data.gov.sg/datasets/d_e1058d6974c877257e32048ab128ad83/view) under the [Singapore Open Data Licence](https://developers.data.gov.sg/open-data-licence). Readings are shown separately with their timestamps.

For optional indoor observations run `python3 reference.py` with Python 3.10+ from this folder. Open the printed loopback URL and choose **Look up indoor samples**. The tool selects matching [AirGradient](https://www.airgradient.com/documentation/kb/global-indoor-air-quality-dataset/) public metadata and measurements on the first page, drops readings older than 15 minutes and calculates separate CO₂ and PM2.5 medians for at least five valid sites. Results are cached for five minutes. Provider and data source are AirGradient. Derived data retain [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). No station identifiers or coordinates are included in the response. This sample does not represent a specific building.

Choose **Use as start values** to use these medians at minute zero. All later values are modeled. The optional tools do not require an API key. Run `node test.js` for deterministic checks and `node browser-test.js` with Playwright installed to test the UI.

Open index.html locally. The baseline uses synthetic observations. No equipment control or safety classification is provided.

Choose a room, scrub to minute 17 and compare the pending minute-15 sample with its arrival at minute 19. Rewind to hide the reading again. Minute 35 has no reading. The minute-45 sample arrives at minute 49. Charts place received values at sample time. Play advances one minute every half second.

For each room the monitor log is generated from a fixed hood-off, ventilation-on run with small deterministic offsets. It is synthetic replay data generated by the same model, so it cannot validate prediction accuracy. The switches change only the simulated lines. The particle axis scales by room.

The one-minute solver integrates a well-mixed volume with constant sources and first-order removal. CO₂ starts at 420 ppm with 0.005 litres per second per occupant. PM₂.₅ starts at 6 µg/m³ with a constant release during minutes 10–35 and excess-particle removal of 0.01 per minute in addition to air exchange. The hood captures 75% of emitted particles without changing air exchange. Ventilation off retains 0.3 air changes per hour. All parameters are illustrative.

Run `node test.js` for closed-form and replay checks. Run `node browser-test.js` with the existing browser test dependencies available. The checks use offline browser contexts at 360 and 1280 pixels.

## Outdoor observations and restart rules

When API responses overlap, each observation hour counts once. The newest valid provider update takes precedence, even if an older response arrives last. Identical repeats collapse into one reading. If the newest updates disagree, **! Conflict** marks the hour and both readings are withheld. This breaks the indoor series and resets restart confirmation. A newer unambiguous revision can resolve the conflict on the next fetch.

Open [outdoor.html](https://labs.atrn.ai/demo/building-failure-lab/air-replay/outdoor.html?lang=en) from this folder. It uses [air.js](air.js), [outdoor.js](outdoor.js) and [outdoor.css](outdoor.css) with the shared [pages.js](../pages.js) and [pages.css](../pages.css). The saved day works offline. **Fetch latest** requests the latest Central Singapore reading and public date queries on demand. No key or location input is needed. A failed request leaves the previous series visible.

1. The page opens on **Intermittent loss**, which removes the 08:00, 10:00 and 12:00 slots and simulates a 90-minute update delay at 16:00 on 20 December 2026. These interruptions are synthetic.
2. Compare all three rules through 23:00 Singapore time. One confirmation gives eight switches. Two and three confirmations both give four switches, with four and six total normal hours held back. The longest uninterrupted waits are one and two hours respectively.
3. Choose three confirmations and jump to **14:00**. Two valid readings have followed the noon gap. One more is needed. Press **Last hour** to return to the full comparison.

![Outdoor readings, the indoor model and two restart rules on one 24-hour axis with four unusable hours shaded](docs/restart.png)

Outdoor readings and the saved series use National Environment Agency [PM₂.₅ via data.gov.sg](https://data.gov.sg/datasets/d_e1058d6974c877257e32048ab128ad83/view), accessed 21 December 2026 under the [Singapore Open Data Licence v1.0](https://data.gov.sg/open-data-licence). The repository MIT license applies to the code. The public observations retain their source terms. No agency endorsement is implied.

Normal means an update timestamp zero to 60 minutes after the observation. This cutoff is an experimental assumption. Missing, delayed or unknown updates reset the streak. Both directions count as transitions, excluding initialization. Wait hours count valid slots held for confirmation, including interrupted attempts. **Max h** counts the longest continuous stretch of those slots through the cursor.

The separate indoor model compares fixed air exchange rates using the same valid hours. It starts each uninterrupted segment at 6 µg/m³ with full outdoor penetration, no indoor source and deposition of 0.6 per hour. These results do not estimate physical switching, exposure or energy savings.

Run `node outdoor-test.js` with the existing browser test dependencies. Add `--live` to check the public endpoint. Browser tests cover playback, reduced motion, connection failure, delayed and missing inputs, and restart comparisons.

## Review a synthetic record anomaly

Open the [record lab](https://labs.atrn.ai/demo/building-failure-lab/air-replay/?lang=en#records). At minute 17, select the pending minute-15 sample. Enter a short exercise note and choose **Confirm & log note**. The reference is the latest sample available then (minute 10). The delayed minute-15 reading arrives at minute 19 but predates the note. At minute 20 the first newly sampled reading is compared with minute 10. At minute 35, select the missing event and log a second note. Advance to minute 40 to compare samples 30 and 40.

Notes are local to this tab and keyed by space, hood, ventilation and event. Reload clears them. Changing time, event or scenario clears unsaved text. Rewinding hides future notes and readings. Annotations cannot alter the frozen log. A comparison reports observed differences only. Notes never operate equipment or change the simulation. Events describe record timing and gaps only.

## Out-of-order replay

Save a note on the minute-15 event at minute 21. At minute 30, its comparison uses samples 20 and 30. The minute-25 sample is still pending. At minute 32 the minute-25 reading arrives alongside a retry of the minute-30 sample. At minute 33 the minute-25 sample is repeated. The chart adds one late marker per pollutant at minute 25. Its header stays at minute 30. Minute 35 is a known gap in the synthetic schedule.

Within one room, collection minute identifies a sample. Retries carry identical values. Only the earliest delivery supplies values. The table lists observed repeats without creating extra observations. A note uses the newest sample available at confirmation and the first received sample collected strictly afterwards. Simultaneous eligible arrivals use the earlier collection minute. Rewinding hides later receipts and retries.

## Occupancy window and comparison

Choose **Example JSON** to download the synthetic input, then select it with **Occupancy**. **Use example** loads the same data directly. The file contains exactly these six fields.

```json
{"schema":"occupancy-window-v1","source":"synthetic","zone":"F3","start":"12:15","stepMinutes":15,"counts":[null,0,3,4]}
```

Use UTF-8 JSON up to 16 KiB. Zone is F1 through F5. Start is a 24-hour quarter-hour timestamp. Each of four consecutive 15-minute blocks holds an integer from 0 through 40 or null. Zone and start label the elapsed hour. The space selector still determines volume and ventilation. Counts affect simulated CO₂ only. Each unknown block uses 0 for the lower run and 40 for the upper run. The concentration difference carries into later known blocks. Export preserves nulls. Reset occupancy restores the preset. Notes are scoped to the active input. The synthetic log is independent of imported occupancy.

The comparison always covers all 60 simulated minutes, even while the log is paused. Each ventilation and hood pair uses the same input. Peak is the maximum minute value. Integral includes background, using one-minute trapezoids in ppm·min or µg/m³·min. After minute 60 the model removes all sources and keeps the same exchange and deposition rates. Recovery is the extra time to reach 10% of that run's peak excess over background, with zero for an already reached target. Low and high identify occupancy scenarios, not ordered recovery times or safety limits. For the example in School kitchen with ventilation and hood on, CO₂ peaks at 472.0 and 848.1 ppm. PM₂.₅ peaks at 187.4 µg/m³. CSV exports the same rounded values.

Quality counts are based on scheduled samples through the cursor. Late intervals run from collection to arrival, pending intervals end at the cursor, and a missing slot covers up to five minutes. The trend is the slope between the last two available observations by sample time. A gap is flagged without imputing a reading.

## Which occupancy block to observe

The comparison footer shows the difference between the two 60-minute CO₂ peaks for each ventilation setting. The peaks may occur at different times. For each unknown block, the simulator fixes that block in turn at each integer from 0 through 40, leaves other unknowns bounded, and averages the resulting 41 peak gaps. The largest reduction from the original gap gets priority. Equal weights are a sensitivity assumption, not a measured occupancy distribution. The hood does not change CO₂. Times marked (+1d) cross midnight. With known counts the footer disappears. The JSON and CSV formats are unchanged.

## Cooking particle experiment

Select School kitchen and ventilation on. In the hood experiment, compare minute 10 startup with a 5-minute delay. Peak PM₂.₅ rises from 187.4 to 305.7 µg/m³ and the 60-minute trapezoidal integral from 5193.7 to 8171.0 µg·min/m³. Both runs use identical inputs except startup time. At 25 minutes of delay the release has ended. Capture starts instantly at the chosen time. The synthetic particle source omits other cooking emissions and spatial variation. This room-level proxy cannot estimate personal dose. The trial is separate from the main hood toggle and CSV.

### Reading history

Expand Reading history at the replay cursor to inspect candidate PM₂.₅ values, query origin, provider update times in Singapore time and the decision for each candidate. Latest and Daily are queries to the same provider. An older update is superseded. Equal newest timestamps with different readings produce a conflict, including when one reading is zero. The panel covers only parsed candidates in the active snapshot. It cannot diagnose a physical sensor or retrieve discarded snapshots.

### Compare successive API snapshots

Select **Fetch latest** twice in the same tab. The first successful fetch establishes a baseline. The next compares outdoor values and quality labels at matching observation timestamps across the full window. Select a changed hour to pause playback and inspect the current candidates. Newly entered slots are counted separately. Timestamp-only edits that leave the value and quality unchanged are ignored. Failed requests and saved examples leave the baseline intact. Reload clears it. A revision identifies a change in the feed, not its physical cause.

### Which revisions affected restart decisions?

Fetch twice in the same tab. The comparison lists hours with different simulated ventilation modes first. **Follow-on** marks an unchanged observation affected by an earlier correction. **Same mode** marks a revised reading or quality flag with no mode difference that hour. Select an hour to inspect its current evidence.

Both simulations begin in Run immediately before the first shared hour and use the selected restart rule. Changing the rule recalculates both snapshots without another request. The count measures differing hourly states, not switches. New and expired hours are excluded, so the full replay may have a different starting history. This comparison does not control equipment.

When a mode difference carries forward, **Inspect reset** jumps to the latest earlier hour where only one replay entered or remained in Hold. Its label shows the old and new quality flags. For example, with two confirmations, filling a missing hour can move the next normal hour from Wait to Run. A PM₂.₅ value edit that leaves quality normal does not replace this link. The evidence panel shows the current snapshot. The link explains the simulated streak reset, not the underlying cause of a sensor fault.

**Simulated Run** counts shared hourly slots that moved into Run (gained) or out of Run (lost). Net hours equal gains minus losses. A zero net can hide a shift in timing, so inspect both counts. Hold ↔ Wait differences are listed separately because both modes pause ventilation in this model. No overlap means no estimate. These are hourly scenario comparisons, not measured fan runtime or energy savings.

**Inspect longest Run loss** opens the first hour of the longest continuous stretch where the previous replay ran and the current replay pauses. Only consecutive shared hourly slots count. Ties open the earliest stretch. The button disappears when no Run hours were lost. The interval is bounded by the comparison window and does not establish the duration of a physical outage.

### Which uncertain observation would change the decision?

Under **Restart rules in detail**, choose a missing, late, conflicting or untimed hour. Each trial treats just that hour as a valid confirmation and replays the selected rule through the cursor. The list ranks trials by additional simulated Run hours, earliest first on ties. The result also compares the two modes at the cursor. In the two-gap example, verifying the first gap adds two Run hours under the two-sample rule and three under the three-sample rule at the end of the replay.

This is a sensitivity check. Other uncertain hours still interrupt confirmation. Effects can overlap and should not be summed. The trial supplies no concentration, changes no evidence or indoor estimate, and makes no prediction about whether verification will succeed.

### Gaps in the hourly record

A timestamp gap breaks the restart streak even when no explicit missing row is present. The next valid hour starts a new confirmation sequence. The indoor model restarts from its assumed initial concentration of 6 µg/m³ instead of carrying the previous estimate across the gap. No concentration is inferred for the missing interval.

If no valid observation exists through the cursor, the verification ranking is unavailable. A timely, unambiguous reading of zero still counts as valid.

### Compare mode changes over time

Open **Restart rules in detail** and find **Mode changes through cursor**. Each row compares the immediate rule with the selected confirmation rule at an hour when either mode changed. In the intermittent example at 09:00 SGT, the immediate rule moves from Hold to Run while the two-sample rule moves from Hold to Wait. Both Hold and Wait pause ventilation, so a mode change need not count as a switch.

Rewind to exclude later transitions or change the confirmation rule to recompute the history. The first sample has no previous state. The comparison skips pairs separated by a timestamp gap and records only hourly endpoints, not events within an hour.

### Inspect a restart interrupted by another data issue

**Inspect latest avoided restart** jumps to the most recent completed Hold → Wait → Hold sequence through the cursor. The immediate rule ran during the intervening normal hours while the selected rule stayed paused. In the intermittent example the latest interval runs from 11:00 until 12:00 SGT. Rewind to 11:00 and the latest completed interval is 09:00–10:00. Open waits, gaps between timestamps and waits ending in Run are excluded. This shows simulated switching behavior only, without estimating equipment wear or the benefit of waiting.

### Compare restart workload

Open **Restart rules in detail** and read **Restart workload** in the intermittent example at the end of the replay. Immediate restart produces four simulated restarts and zero waiting hours. Two confirmations produce two restarts and four waiting hours. Three confirmations produce two restarts and six waiting hours. Both confirmation rules skip two completed brief runs, so their total waits per avoided restart are 2.0 and 3.0 hours respectively.

Starts exclude the initial running state. Wait includes every normal hour spent waiting through the cursor, including pending waits. Only a complete Hold → Wait → Hold sequence counts as avoided. A pending restart may still occur, so a lower start count alone does not prove avoidance. The ratio is undefined (—) until at least one avoidance is confirmed. This comparison measures simulated restart activity and delay, without assigning monetary cost, equipment wear or staffing effort.

### Check recovery after a data interruption

Open **Restart rules in detail** and read **Restart follow-up** for the selected rule. Review the first flagged observation and the restart time in SGT. Repeated holds during confirmation stay in one incident. A simulated restart remains pending until the next consecutive hourly slot. Another Run confirms that single follow-up. A new Hold marks the previous restart as interrupted and opens another incident. A timestamp gap prevents confirmation.

In the intermittent example, two confirmations restart at 14:00 and pass the 15:00 follow-up. Three confirmations restart at 15:00 and encounter a delayed record at 16:00. Rewind to inspect only evidence available through the cursor. This checks continuity of a simulated decision, not airflow, fan condition or indoor safety.

### Compare three rooms during overlapping equipment faults

Open **Compare three rooms** on the saved outdoor record. Office and Meeting share a simulated fan outage from hour 4 up to hour 6. In the combined case Meeting also loses its branch from hour 5 up to hour 9. Studio has independent equipment. Choose fan only or no equipment faults to isolate each effect at the same cursor position.

Every room requires an available path and consecutive normal outdoor observations. A blocked hour resets confirmation. Paused hours include Hold and Wait, counting overlapping faults once. With two confirmations, Office restarts at 07:00 SGT and Meeting at 10:00, confirmed one hour later in each case. Through 11:00 the totals are 3, 6 and 0 paused hours respectively. The room panel alone applies these synthetic faults. It does not measure room airflow or infer actual equipment failure.

### Prioritize persistent indoor particle deviations

In **Compare three rooms**, use the combined outage and two confirmations. At 07:00 SGT on the saved record, Meeting is first with four consecutive flagged hours and 6.42 µg/m³ simulated excess PM₂.₅. Office has three flagged hours in total but no active streak. Switching to fan only clears the active queue at that hour.

Each room and its continuously ventilated reference start at 6 µg/m³. Both use the same outdoor input, a constant synthetic indoor source of 12 µg/m³ per hour and removal of 0.6 per hour. Air exchange is 2 ACH during Run and 0.3 ACH otherwise, with the reference fixed at 2 ACH. The model integrates one hour per slot. An endpoint at least 3 µg/m³ above reference counts as one flagged hour. This illustrative marker does not establish safety or continuous exposure duration. Missing or rejected observations break streaks and reset both estimates. Totals count valid flagged slots only. Active rooms rank by consecutive hours then unrounded excess, with identical results sharing rank.

### Isolate the first hour of a restart

Under **Compare three rooms**, open **Restart effect**. The latest incident in each room supplies its own restart hour. Two simulations start from the same preceding indoor PM₂.₅ estimate and share that hour’s outdoor reading, indoor source and removal rate. Only ventilation changes. Compare the end of the restart hour at 2 ACH with continued pause at 0.3 ACH. Effect is Run minus Paused, taken from the two rounded values shown. A positive value means restarting increased modeled PM₂.₅.

With the saved record, combined faults and two confirmations, Office starts at 14.86 µg/m³ before the 07:00 SGT slot. Run ends at 8.94 versus 14.94 if paused, a matched effect of −6.00 µg/m³. Meeting restarts at 10:00 with an effect of −5.51 µg/m³. These are separate within-room comparisons. No estimate appears before restart or without adjacent valid observations. The model does not establish real equipment performance or a causal effect in an occupied building.

### Time to a modeled PM₂.₅ target

Below **Restart effect**, set **Simulated PM₂.₅ target** to 8, 10 or 15 µg/m³. The target table follows the latest simulated restart in each room through the cursor, even if a new hold has begun. A baseline at or below the target counts as zero hours. Otherwise the first hourly endpoint at or below it counts, starting at one hour for the restart slot. **Not reached** gives the checked duration so far. Missing evidence, interrupted ventilation and no restart are distinct outcomes. No future values or interpolation are used.

With saved observations, combined faults, two confirmations and an 8 µg/m³ target, Office reaches the target in two hours. At 10:00 SGT Meeting has checked one hour without reaching it. Advance to 12:00 to see attainment after three hours. These example targets do not define safety or demonstrate sustained recovery.

### Follow one cooking particle route

In the 2D or 3D kitchen, select **Total captured** or **Total to room** to isolate that path. Select it again to restore both. The same choice follows the clock across views. With a five-minute delay, the 15-minute mark has 90 mg released into the room and none captured. Advance to minute 16 to see 94.5 mg enter the room in total and 13.5 mg captured.

The totals integrate completed cooking minutes. The rate display describes the next minute. Room entry is cumulative before air exchange and settling, whereas the concentration dots show the current mixed concentration. Highlighting changes only the illustration. The paths do not predict individual trajectories or personal exposure.

### Compare simultaneous observations

[Open the recorded week](https://labs.atrn.ai/demo/building-failure-lab/air-replay/?lang=en#week). **Largest rise** and **Largest fall** jump to the end of the reference sensor's strongest one-hour CO₂ changes across the seven days. Only five consecutive quarter-hour means on one day qualify. The other rows show simultaneous measurements, without assigning sensors to rooms. The bars use a common 0–2,000 ppm scale. Use **−15** and **+15** to step in minutes. A dash before 01:00 means the comparison would cross midnight.

On 22 March, the rise ends at 09:00 (+945 ppm) and the fall ends at 13:45 (−484 ppm). During the latter hour both other sensors rose. **PM gap** selects 08:00 on the separate particle sensor. Step forward once to see a recorded zero at 08:15. Expand **How to read the records** for all five values per series. The comparison follows the existing clock without changing floor-plan annotations or simulation inputs.

See [data and reproduction notes](SOURCES.md#matched-sensor-windows). Run `node sensor-window.test.cjs` with Playwright and Chrome installed. All observations are bundled, so replay needs no data service.

### Find simultaneous differences and gaps

Open [the recorded week](./index.html?lang=en#week). The day strip shows the spread between three CO₂ devices, scaled to the week's largest spread. Ticks underneath mark missing samples on a separate PM₂.₅ device. Tap a bar, use arrow keys for 15 minutes or Page Up/Down for one hour. Home and End stay within the selected day.

On 22 March, **Fastest widening** shows the spread growing from 277 to 1,198 ppm between 08:00 and 09:00. **Widest gap** jumps to 12:45 (1,221 ppm). **Longest PM gap** selects 17 March at 17:45. Use **Inspect on plan** to choose a hypothetical inspection location and save the time. Returning to the comparison keeps the cursor. Recalling a mark restores the readings. No room assignment or control action is implied.

Run `node sensor-window.test.cjs` and `node record-plan.test.cjs` for navigation and bookmark checks. See [source and interpretation](SOURCES.md#simultaneous-spread).
