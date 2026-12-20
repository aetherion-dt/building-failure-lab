# Building Failure Lab

Open index.html locally. All inputs are synthetic. No server or network is needed.

Select an equipment node or room terminal to interrupt its supply. Change duration to compare the fault and healthy operation over the same interval. Restore supply clears the fault and recalculates from the initial state. It does not simulate recovery over time.

## Reproduce a failure

At 60 minutes, select North. Studio, Forum and Archive lose ventilation. The affected population is 16 + 24 + 0 = 40. Forum reaches 2,820 ppm. Selecting Archive alone interrupts one room with zero occupants.

| Fault | Rooms offline | People affected | Highest final CO₂ (ppm) | Idle fan energy (kWh) |
| --- | ---: | ---: | ---: | ---: |
| None | 0 | 0 | 1180 | 0.525 |
| North | 3 | 40 | 2820 | 0.375 |
| Intake | 6 | 72 | 2820 | 0 |

Run `node test.js` to check hand-listed room sets and population totals for all ten states, concentration and energy examples, and invalid inputs. These checks verify the model against synthetic expectations. No field measurements were used.

## Assumptions

- model.js lists each room, fixed occupants and volume in cubic metres. Intake supplies North and South. Each branch supplies three terminals. One failed node disables all descendants. Only occupants of disconnected rooms count as affected.
- Each room starts at outdoor concentration (420 ppm). Each person emits 0.005 litres of CO₂ per second. For volume V and population N, the source S is 5N/V ppm per second. With air exchange rate k = 3/3600 per second and elapsed seconds t, concentration is 420 + S(1 − exp(−kt))/k. With no supply it is 420 + St.
- Idle energy sums 1.5 × kV × hours over online empty rooms, assuming 1.5 kW per cubic metre per second and no required empty-room ventilation. Reduced consumption during failure includes lost service.
- This simplified model omits leakage, recirculation, controls, redundant feeds and thermal loads. CO₂ alone cannot describe overall air quality. Use for scenario exploration only.
