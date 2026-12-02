"""Reproduce the v308 corner camera from the v307 model landmarks and October photo."""

import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares


def pack(pose):
    return np.array([*pose["eye"], pose["yaw"], pose["el"], pose["fovDeg"], pose["rollDeg"]])


def project(vectors, pose, size):
    # Matches the reflected campus photo projection in hope-photo-camera-fit.js.
    yaw, tilt, fov, roll = pose[3:]
    sy, cy = np.sin(yaw), np.cos(yaw)
    st, ct = np.sin(tilt), np.cos(tilt)
    right = vectors @ [cy, 0, -sy]
    up = vectors @ [-sy * st, ct, -cy * st]
    depth = vectors @ [-sy * ct, -st, -cy * ct]
    sr, cr = np.sin(np.radians(roll)), np.cos(np.radians(roll))
    focal = size[1] / (2 * np.tan(np.radians(fov) / 2))
    return size / 2 - focal * np.column_stack([right * cr - up * sr, up * cr + right * sr]) / depth[:, None]


def offsets(records, pose, size):
    vectors = np.array([p["world"] for p in records]) - pose[:3]
    return project(vectors, pose, size) - size * np.array([p["photo"] for p in records])


def main():
    path = Path(__file__).resolve().parents[1] / "docs/qa/round47-block-a-corner.json"
    data = json.loads(path.read_text())
    size = np.array(data["comparisonSize"])
    baseline = pack(data["baseline"])
    points = data["points"]
    weight = np.sqrt(np.array([p["weight"] for p in points]))
    vp = data["vanishingPoints"]
    directions = np.array([[1, 0, 0], [0, 0, 1]])
    reference = np.array([vp["acrossGable"], vp["alongVeranda"]])

    def residuals(pose):
        landmarks = offsets(points, pose, size) * weight[:, None]
        horizon = (project(directions, pose, size) - reference) * vp["residualMultiplier"]
        return np.concatenate([landmarks.ravel(), horizon.ravel()])

    # Search the adjacent court and use a robust residual on this photo's pixel scale.
    candidate = least_squares(
        residuals, baseline, loss="soft_l1", f_scale=30,
        bounds=([44, .65, 1, -3, -.30, 56, -6], [50.2, 2.35, 8.2, -2.1, .24, 108, 6]),
    ).x
    if not np.allclose(candidate, pack(data["candidatePose"]), atol=.0001, rtol=0):
        raise ValueError(f"Camera differs from the recorded result: {candidate}")
    for name in ["points", "holdout"]:
        means = [np.linalg.norm(offsets(data[name], pose, size), axis=1).mean()
                 for pose in [baseline, candidate]]
        print(f"{name} ({len(data[name])}), mean point error: {means[0]:.2f} -> {means[1]:.2f} px")


if __name__ == "__main__":
    main()
