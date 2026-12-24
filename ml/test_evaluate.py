import pytest
from ml.evaluate import evaluate

# Abstract test labels exercise arithmetic only.
row = dict(approved_for_evaluation=True,rights_id="fixture",split="test",
           speaker="a",session="b",module="test",version="test",corpus="fixture",
           mode="speaking",language="und",probabilities={"x":.75,"y":.25},
           truth="x",abstain=False)


def test_metrics_and_abstention():
    result = evaluate([row, dict(row,truth="y",abstain=True)])[0]
    assert result["coverage"] == .5
    assert result["macro_f1"] == .5
    assert result["ece"] == .25
    assert result["release"] == "blocked_pending_review"


@pytest.mark.parametrize("change", [
    {"approved_for_evaluation":False}, {"split":"train"}, {"mode":"singing"},
    {"probabilities":{"x":.1,"y":.4}}, {"corpus":""}
])
def test_reject(change):
    with pytest.raises(ValueError):
        evaluate([row,dict(row,**change)])
