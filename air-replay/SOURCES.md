# Data attribution

Veliskaki, Angeliki · Koltsios, Stavros · Giannopoulos, Georgios · Klonis, Panagiotis · Bazakas, Charalampos · Papadopoulou, Georgia · Kuivjõgi, Helena · Võsa, Karl-Villem · Ferrantelli, Andrea · Kurnitski, Jarek · Ioannidis, Dimosthenis · Tzovaras, Dimitrios (2025). [SmartlivingEPC public building BIM model and measurements](https://doi.org/10.5281/zenodo.15782433), v1. Zenodo. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).


## Archived observations

The [Taltech.zip dataset](https://zenodo.org/api/records/15782433/files/Taltech.zip/content) was reduced to seven source calendar days, 17–23 March 2025. Timestamps are taken as recorded, with no inferred time zone. Each of 96 daily intervals includes observations from its start, excluding the next quarter-hour. Samples in the same interval are averaged per variable, rounded to two decimals. Missing intervals are null and interrupt the line. Data and derivative plots retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- d2948a1d-b2a0-435b-a9f6-abe67df61b70 · CO2SENSOR (ppm), TEMPERATURESENSOR (°C), HUMIDITYSENSOR (%).
- 08e2d921-2317-4642-b003-90bc1fce878a · PM25SENSOR (µg/m³), separate device.

Device placement relative to the floor plan is unverified. The replay does not establish room identity, occupancy, an emission event or actual ventilation operation. Any selected-room initialization is a hypothetical scenario.

## Matched sensor windows

The sensor comparison in `sensor-window.js` uses two more CO₂ and temperature series from the same CC BY 4.0 archive and dates. Labels are the first eight characters of each device UUID. The rows are devices, with no implied distance, floor or room assignment.

- d9a2275e-351a-4095-9e35-7cae87c0112f
- f4a76a84-7b19-4f32-a681-3eabdaeaaabe

To reproduce, verify Taltech.zip against the publisher's MD5 `6d424bca6c555bf862a7cdf3ee8f906e`. Read the CSVs named with each UUID followed by `_CO2SENSOR.csv` or `_TEMPERATURESENSOR.csv`. For each source date, place numeric values into slot 4 × hour + floor(minute / 15). Use the arithmetic mean rounded to two decimals, or null for an empty slot. Concatenate days in ascending order. The two arrays per device contain CO₂ then temperature. All 672 bins per variable are populated on each selected device, which does not guarantee uninterrupted sampling within a bin. Re-aggregation of the reference device matched all 1,344 existing CO₂ and temperature values. PM₂.₅ is from a separate device and is never substituted into a missing bin.

For 22 March at 08:00 and 09:00 the reference CO₂ readings are 699 and 1,644 ppm. The corresponding pairs on the two devices above are 457 and 523, and 422 and 446 ppm. All times refer to interval starts.

The [published IFC](https://zenodo.org/api/records/15782433/files/DS3_TalTech_V4.ifc/content) matched the record checksum `c1b4a6df891a1ae8f311eea6a149ed2a`. A case-insensitive search for `IFCSENSOR(` and the eight-character UUID prefixes of the seven CO₂ devices found no matches. This check cannot rule out an external mapping or alternate identifiers. No room assignment is made.

## Three classroom windows

Universitat Politècnica de Catalunya, [Study of sensor positioning and ventilation strategies in classrooms](https://doi.org/10.5281/zenodo.14621677), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). For the measurement layout, see [Marín et al., Indoor Air](https://doi.org/10.1155/ina/5517242).

The viewer selects three periods on 10 March 2022. Each has three simultaneous channels. The extract contains 597 sensor and minute pairs, including occupancy and the original ventilation code where available. Drawn boundaries and a continuous colour field illustrate the discrete readings. The device layout does not identify TalTech rooms and does not calibrate the extraction hood.

Run `python3 classroom/prepare.py ieq-dataset.csv > /tmp/classroom-data.js` from the air-replay directory and compare the result with [classroom-data.js](classroom/classroom-data.js).

## Simultaneous spread

The comparison reuses the three archived CO₂ series above. Each quarter-hour spread is the highest minus the lowest of three valid device means. The largest increase compares endpoints one hour apart only when all five slots are complete within the day. A separate search counts consecutive missing PM₂.₅ bins within each day. Ties use the earliest occurrence. On 17 March 2025, 17:30 and 18:30 both read zero around three missing bins from 17:45 to 18:30 (end excluded). These are gaps in archived values, with no inference about sensor failure. Device differences cannot establish room differences or a ventilation response.
