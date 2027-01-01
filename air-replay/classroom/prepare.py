"""Extract three time windows from https://doi.org/10.5281/zenodo.14621677.

Usage: python3 prepare.py ieq-dataset.csv > classroom-data.js
Uses the CC BY 4.0 dataset by Universitat Politècnica de Catalunya.
See Marín et al., Indoor Air (2025), doi:10.1155/ina/5517242.
"""

import csv
import hashlib
import io
import json
from datetime import datetime, timedelta
from pathlib import Path
import sys

SHA = "4a6e57349edf3ab2e0cdfef61f13cfd1941c059a4e2714eefc5dfa74430356a2"
SENSORS = ("C1", "C2", "D")
VENT = {"": 0, "None_v": 1, "SS": 2, "Cross": 3}
# Minute at a transition in the source, not a detected step or occupant action.
CONDITIONS = {
    "C": (65, [5, 3, 2], "10:43", "None_v", "Cross"),
    "A": (69, [5, 6, 2], "09:20", "SS", "None_v"),
    "B": (65, [5, 1, 2], "11:18", "", "SS"),
}


def read_int(value):
    n = float(value)
    if not n.is_integer() or n < 0:
        raise ValueError("Missing or unexpected observation")
    return int(n)


def process(content):
    if hashlib.sha256(content).hexdigest() != SHA:
        raise ValueError("The input revision changed")
    table = list(csv.DictReader(io.StringIO(content.decode("utf-8-sig"))))
    result = {}
    for room, (length, sections, event, before, after) in CONDITIONS.items():
        run = "20220310_Escola Lola Anglada_" + room + "_20220310"
        rows = [r for r in table if r["Measure_ID"] == run]
        times = [datetime.fromisoformat(r["Datetime"]) for r in rows]
        if len(rows) != length or any(
            v != times[0] + timedelta(minutes=i) for i, v in enumerate(times)
        ):
            raise ValueError("Unexpected time order or sample gap")
        onset = next(i for i, dt in enumerate(times) if dt.strftime("%H:%M") == event)
        if rows[onset - 1]["Ventilation"] != before or rows[onset]["Ventilation"] != after:
            raise ValueError("Event window changed")
        frames = []
        for r in rows:
            if (r["Aula"] != room or r["Distribution"] != "Apart"
                    or [read_int(r[k]) for k in SENSORS] != sections):
                raise ValueError("Unexpected sensor map")
            # CO2R uses a different numerical scale. Do not infer a conversion.
            values = [read_int(r["CO2" + k]) for k in SENSORS]
            if any(v < 300 or v > 3000 for v in values):
                raise ValueError("Inspect the channel scale")
            frames.append([read_int(r["Occupancy"]), VENT[r["Ventilation"]], *values])
        result[room] = dict(start=60 * times[0].hour + times[0].minute, zones=sections,
                            event=onset, samples=frames)
    return result


if __name__ == "__main__":
    series = process(Path(sys.argv[1]).read_bytes())
    print("// UPC, CC BY 4.0, doi:10.5281/zenodo.14621677. Selected minute records, 2022-03-10.")
    print("const classroomData = " + json.dumps(series, separators=(",", ":")) + ";")
