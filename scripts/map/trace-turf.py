#!/usr/bin/env python3
"""Turns a gang tablet screenshot of one gang's turf into points for guide.json's gangTurf.

    python3 -m pip install opencv-python-headless numpy Pillow
    python3 scripts/map/trace-turf.py screenshot.png --postal 911 --outline "#e07f1b"

The gang tablet uses the same map as the guide, so the screenshot is matched against the guide's own tiles
(dist/map/tiles/5) to find where it is and how far it is zoomed. Then the turf's outline is found by its colour and traced.

  --postal    a postal inside or near the turf, so the match only searches that part of the map (from dist/map/postals.json)
  --outline   the colour of the turf's outline line in the screenshot. Pick it with any colour picker.

It prints the "points" list to paste into a gangTurf entry, and writes <screenshot>-traced.png beside the screenshot with the
traced shape drawn in magenta. Check that picture before using the points.
"""
import argparse, json, os, sys
import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, '..', '..', 'dist')
TILE, WINDOW = 256, 2600


def map_window(cx, cy):
    """The guide's map around (cx, cy) at full size, stitched from the zoom 5 tiles, with its top-left corner."""
    x0, y0 = max(0, cx - WINDOW // 2) // TILE * TILE, max(0, cy - WINDOW // 2) // TILE * TILE
    cols = rows = WINDOW // TILE + 2
    out = np.full((rows * TILE, cols * TILE, 3), (193, 160, 113), np.uint8)
    for r in range(rows):
        for c in range(cols):
            path = os.path.join(DIST, 'map', 'tiles', '5', str(x0 // TILE + c), f'{y0 // TILE + r}.webp')
            if os.path.exists(path):
                out[r * TILE:(r + 1) * TILE, c * TILE:(c + 1) * TILE] = cv2.imread(path)
    return out, (x0, y0)


def locate(shot, area, origin):
    """The transform from screenshot pixels to map pixels, found by matching features at a few zooms."""
    sift = cv2.SIFT_create(8000)
    k1, d1 = sift.detectAndCompute(cv2.cvtColor(shot, cv2.COLOR_BGR2GRAY), None)
    best = None
    for scale in (1.0, 0.75, 0.5, 0.35):
        small = cv2.resize(cv2.cvtColor(area, cv2.COLOR_BGR2GRAY), None, fx=scale, fy=scale)
        k2, d2 = sift.detectAndCompute(small, None)
        if d2 is None:
            continue
        good = [a for a, b in cv2.BFMatcher().knnMatch(d1, d2, k=2) if a.distance < 0.8 * b.distance]
        if len(good) < 6:
            continue
        src = np.float32([k1[m.queryIdx].pt for m in good])
        dst = np.float32([k2[m.trainIdx].pt for m in good]) / scale + origin
        M, inliers = cv2.estimateAffinePartial2D(src, dst, method=cv2.RANSAC, ransacReprojThreshold=8)
        if M is not None and (best is None or inliers.sum() > best[0]):
            best = (int(inliers.sum()), M)
    if not best or best[0] < 10:
        sys.exit('Could not find the screenshot on the map. Try a postal closer to the turf, or a screenshot with more roads in it.')
    return best[1]


def outline_shape(shot, colour):
    """The outer edge of the largest line drawn in the outline colour, as a list of screenshot pixels."""
    rgb = np.uint8([[[int(colour[i:i + 2], 16) for i in (5, 3, 1)]]])
    hue = int(cv2.cvtColor(rgb, cv2.COLOR_BGR2HSV)[0, 0, 0])
    hsv = cv2.cvtColor(shot, cv2.COLOR_BGR2HSV).astype(int)
    diff = np.minimum(abs(hsv[..., 0] - hue), 180 - abs(hsv[..., 0] - hue))
    line = ((diff <= 7) & (hsv[..., 1] > 140) & (hsv[..., 2] > 120)).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(line)
    if count < 2:
        sys.exit('No line of that colour was found. Check the --outline colour.')
    biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    ring = cv2.morphologyEx((labels == biggest).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    contours, _ = cv2.findContours(ring, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    return cv2.approxPolyDP(max(contours, key=cv2.contourArea), 1.5, True)[:, 0, :].astype(float)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('screenshot')
    parser.add_argument('--postal', required=True)
    parser.add_argument('--outline', required=True, help='for example "#e07f1b"')
    args = parser.parse_args()
    postals = json.load(open(os.path.join(DIST, 'map', 'postals.json')))
    if args.postal not in postals:
        sys.exit(f'Postal {args.postal} is not in dist/map/postals.json.')
    shot = cv2.imread(args.screenshot)
    if shot is None:
        sys.exit('Could not open the screenshot.')
    area, origin = map_window(*postals[args.postal])
    M = locate(shot, area, origin)
    shape = outline_shape(shot, args.outline.lower())
    points = [[int(round(x)), int(round(y))] for x, y in np.c_[shape, np.ones(len(shape))] @ M.T]
    check = shot.copy()
    cv2.polylines(check, [shape.astype(np.int32)], True, (255, 0, 255), 2)
    cv2.imwrite(os.path.splitext(args.screenshot)[0] + '-traced.png', check)
    print('"points": ' + json.dumps(points, separators=(', ', ': ')))


if __name__ == '__main__':
    main()
