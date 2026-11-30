"""Repack the original campus CAD vertices losslessly for the browser.

Run with a legacy hope-model-data.js containing the original base64 float arrays
and an output JS path. Every binary32 bit, mesh label and vertex order is kept.
"""
import argparse
import base64
import json
import re
import struct
from pathlib import Path


def encoded(data):
    return base64.b64encode(data).decode("ascii")


def deltas(values):
    data = bytearray()
    previous = 0
    for value in values:
        delta = value - previous
        previous = value
        n = 2 * delta if delta >= 0 else -2 * delta - 1
        while n >= 128:
            data.append((n & 127) | 128)
            n >>= 7
        data.append(n)
    return encoded(data)


def pack(source):
    def declaration(name):
        return json.loads(re.search(r"const " + name + r"=(.*?);\n", source)[1])

    groups = [declaration("MODEL_MESHES"), declaration("MODEL_LINES")]
    vectors = {}
    position_ids, normal_ids = [], []
    for group, records in enumerate(groups):
        for record in records:
            raw = base64.b64decode(record.pop("vertices"), validate=True)
            mesh = group == 0
            if len(raw) != 12 * record["n"] * (2 if mesh else 1):
                raise ValueError("Invalid vertex count on " + record["id"])
            for i, triple in enumerate(struct.iter_unpack("<III", raw)):
                index = vectors.setdefault(triple, len(vectors))
                (normal_ids if mesh and i % 2 else position_ids).append(index)

    # Sorting the raw bits is independent of float equality (including -0.0).
    scalars = sorted({value for triple in vectors for value in triple})
    scalar_ids = {value: i for i, value in enumerate(scalars)}
    pack32 = struct.Struct("<I").pack
    tables = {
        "vectorCount": len(vectors),
        "scalarBytes": encoded(b"".join(map(pack32, scalars))),
        "axes": [deltas(scalar_ids[triple[axis]] for triple in vectors) for axis in range(3)],
        "positionIds": deltas(position_ids),
        "normalIds": deltas(normal_ids),
    }
    compact = lambda value: json.dumps(value, separators=(",", ":"))
    decoder = Path(__file__).with_name("model-geometry-reader.js").read_text()
    return (decoder + "\nconst [MODEL_MESHES,MODEL_LINES]=readCampusGeometry(" +
            compact(groups) + ",\n" + compact(tables) + ");\nconst CAD_MANIFEST=" +
            compact(declaration("CAD_MANIFEST")) + ";\n")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("source", type=Path)
    ap.add_argument("output", type=Path)
    args = ap.parse_args()
    args.output.write_text(pack(args.source.read_text()))
