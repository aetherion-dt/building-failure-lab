# Building Failure Lab

Open index.html locally. All inputs are synthetic. No server or network is needed.

Toggle any combination of equipment and room terminals. The highlighted column controls the network view. Use Start succeeds or Start fails to switch between outcomes. Change duration to compare the fault and healthy operation over the same interval. Restore supply clears the fault and recalculates from the initial state. It does not simulate recovery over time.

## Shared standby fan

The initial scenario trips North and South together. One standby fan can serve one failed branch immediately at normal flow, with fixed North priority regardless of selection order. It uses the same intake and specific fan power. The other branch stays offline. An upstream intake outage blocks both paths. A failed terminal stays disconnected even if its branch recovers. The two columns agree when transfer is blocked or unnecessary.

At 60 minutes with both branches tripped, compare these synthetic outcomes.

| Start | Offline rooms | People affected | Peak CO₂ (ppm) | Fan kWh | Idle subset (kWh) |
| --- | --- | ---: | ---: | ---: | ---: |
| Success | Lab, Office, Gallery | 32 | 2220 | 0.6750 | 0.1500 |
| Failure | All six | 72 | 2820 | 0 | 0 |

To test a downstream failure, deselect South and trip Forum. A successful transfer restores Studio and Archive while Forum remains offline. Peak CO₂ remains 2820 ppm in both cases, even though the affected population drops from 40 to 24.

## Reproduce a failure

At 60 minutes, restore supply, select North and choose Start fails. Studio, Forum and Archive lose ventilation. The affected population is 16 + 24 + 0 = 40. Forum reaches 2,820 ppm. Selecting Archive alone interrupts one room with zero occupants.

| Fault | Rooms offline | People affected | Highest final CO₂ (ppm) | Idle fan energy (kWh) |
| --- | ---: | ---: | ---: | ---: |
| None | 0 | 0 | 1180 | 0.525 |
| North | 3 | 40 | 2820 | 0.375 |
| Intake | 6 | 72 | 2820 | 0 |

Run `node test.js` to check hand-listed room sets and population totals for the healthy state and nine single faults, concentration and energy examples, and invalid inputs. An independent branch truth table checks all 512 subsets of nine faults under both transfer outcomes at 60 minutes, including room identities, population, rounded concentrations and energy. Run `node ui-test.js` with the browser automation module required by that file and its configured browser available for touch and layout checks at four viewport widths. These checks verify the model against synthetic expectations. No field measurements were used.

## Assumptions

- model.js lists each room, fixed occupants and volume in cubic metres. Intake supplies North and South. Each branch supplies three terminals. A branch node shows delivered service, including standby coverage. A thick border marks the failed primary. Only occupants of disconnected rooms count as affected.
- Each room starts at outdoor concentration (420 ppm). Each person emits 0.005 litres of CO₂ per second. For volume V and population N, the source S is 5N/V ppm per second. With air exchange rate k = 3/3600 per second and elapsed seconds t, concentration is 420 + S(1 − exp(−kt))/k. With no supply it is 420 + St.
- Total fan energy sums specific fan power times delivered flow times hours over online rooms. Idle energy sums 1.5 × kV × hours over online empty rooms, assuming 1.5 kW per cubic metre per second and no required empty-room ventilation. Reduced consumption during failure includes lost service.
- This simplified model omits leakage, recirculation, controls, redundant feeds transfer delays, startup energy and thermal loads. CO₂ alone cannot describe overall air quality. Use for scenario exploration only.
