# Evaluation gate

No weights, licensed artist profiles, listener ratings, consented recordings or language validation sets are included. All inference stays disabled. No benchmark of an actual model has run.

Run `python3 -m ml.evaluate < /path/to/approved.json` offline with a JSON list of authorized prediction rows. See test_evaluate.py for field names. Use opaque group IDs. Include partition membership for all splits. Use a separate file for each evaluation experiment. The operator must verify the approval record and consent independently. Never put evaluation data in Git.

Partition speakers, sessions, artists and songs before feature fitting. Check duplicate performances separately. For singing include artist and song groups. The evaluator rejects overlap and groups test metrics by module, version, corpus, mode and language. It counts abstentions as missed labels in F1 and reports ten-bin top-class ECE and multiclass Brier on all predictions before abstention. It never approves a release.

| Module | Status | Required evidence |
|---|---|---|
| Speech and singing expression | Disabled separately | Consented, mode-specific multilingual annotations, calibration, class coverage, agreement, locked speaker splits and confidence intervals |
| Language identification | Disabled | Separate consent, labeled code switching, speech and singing tests, user correction and abstention |
| Listener perception | Disabled | Opt-in matched raters, agreement, withdrawal, locale and bias review |
| Style matching | No index built | Verified commercial processing and profiling rights for every source, versioned aggregate style features, held-out retrieval and human comparisons |
| Song fit | Disabled | Licensed melody and tessitura, keys, performance mode, territory and expiry checks |

Before approval record the dataset permissions and expiry, model and corpus versions, pre-registered sample sizes, slices, exclusions, test results, bias checks, failure examples, rollback and accountable reviewer. See docs/ML_SPECIFICATION.md for proposed thresholds. Sparse or missing labels block release.
