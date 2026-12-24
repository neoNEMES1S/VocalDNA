"""Offline evaluation of precomputed classifications. Never loads audio."""
from collections import Counter, defaultdict
from math import isclose, isfinite
import json
import sys


def evaluate(rows):
    partitions = {}
    groups = defaultdict(list)
    for row in rows:
        if row["approved_for_evaluation"] is not True or not row["rights_id"]:
            raise ValueError("Missing evaluation rights")
        split = row["split"]
        if split not in ("train", "validation", "test"):
            raise ValueError("Invalid split")
        for field in ("speaker", "session", "artist", "song"):
            key = row.get(field)
            if not key and (field in ("speaker", "session") or row["mode"] == "singing"):
                raise ValueError("Missing group")
            if key and partitions.setdefault((field, key), split) != split:
                raise ValueError("Overlapping partitions")
        if split == "test":
            group = tuple(row[k] for k in ("module","version","corpus","mode","language"))
            if not all(group):
                raise ValueError("Missing provenance")
            groups[group].append(row)
    if not groups:
        raise ValueError("No test set")
    return [{"slice": key, **metrics(group)} for key, group in groups.items()]


def metrics(rows):
    actual = Counter()
    predicted = Counter()
    correct = Counter()
    bins = defaultdict(list)
    brier = 0
    labels = set(rows[0]["probabilities"])
    for row in rows:
        p = row["probabilities"]
        y = row["truth"]
        if (set(p) != labels or y not in p or len(p) < 2
                or any(not isfinite(v) or not 0 <= v <= 1 for v in p.values())
                or not isclose(sum(p.values()), 1, abs_tol=1e-6)):
            raise ValueError("Invalid class distribution")
        best = max(sorted(p), key=p.get)
        actual[y] += 1
        if not row["abstain"]:
            predicted[best] += 1
            correct[y] += int(best == y)
        bins[min(9, int(p[best] * 10))].append(p[best] - int(best == y))
        brier += sum((p[k] - int(k == y))**2 for k in p)
    n = len(rows)
    f1 = {k: 2*correct[k]/max(1,actual[k]+predicted[k]) for k in sorted(labels)}
    majority = max(actual.values())
    return {"n": n, "coverage": sum(predicted.values())/n, "f1": f1,
            "macro_f1": sum(f1.values())/len(f1),
            "majority_macro_f1": 2*majority/(majority+n)/len(labels),
            "ece": sum(abs(sum(b)) for b in bins.values())/n,
            "brier": brier/n, "missing_classes": sorted(labels-set(actual)),
            "release": "blocked_pending_review"}


if __name__ == "__main__":
    print(json.dumps(evaluate(json.load(sys.stdin)), indent=2))
