# Editor measurements

The [measurement protocol](../PERFORMANCE_MEASUREMENT.md) uses Chromium 149.0.7827.55 on the same eight-CPU Linux runner for both builds. Each cell below is median / worst milliseconds over five independent contexts. Phone means 390 × 844 at native CPU and loopback speed, not a real handset. Slow means 1440 × 900, 4× CPU slowdown, 100 ms added latency and 4 Mbps per response, including frame requests. The browser clock starts at navigation, not hydration. The first live result must be fitted and interactive.

## V1 reference

Application source `2666d43`, checkout `821ef51` (only plans, CI and harness changes), default manifest `c9372592fc55ae96b195bc4e50c7da75c2d3891ce2dc204264679a6cfb92a989`. Original local report `reports/v2-performance/reference-original.json`, SHA-256 `2ec5a0b499edaf8dda52e8cc2afdbb9f72af43e92e189c3d1ee0e52815c57313`. This is the full follow-up measurement of the preserved reference, not a claim that all 360 observations preceded development.

| Profile / starter |   Cold source |     Cold live | Click to live | Warm edit | Warm burst |
| ----------------- | ------------: | ------------: | ------------: | --------: | ---------: |
| Phone flowchart   |     125 / 346 |     749 / 994 |     533 / 643 | 439 / 446 |  431 / 509 |
| Phone sequence    |     148 / 199 |     694 / 725 |     465 / 511 | 393 / 421 |  390 / 407 |
| Phone Gantt       |     156 / 224 |     669 / 763 |     423 / 449 | 374 / 407 |  361 / 378 |
| Desktop flowchart |     160 / 230 |     745 / 761 |     503 / 524 | 416 / 421 |  413 / 444 |
| Desktop sequence  |     148 / 252 |     663 / 749 |     441 / 488 | 355 / 432 |  357 / 381 |
| Desktop Gantt     |     123 / 150 |     685 / 695 |     494 / 515 | 341 / 379 |  358 / 420 |
| Slow flowchart    | 1,106 / 1,209 | 4,725 / 5,092 | 3,380 / 3,611 | 638 / 728 |  680 / 735 |
| Slow sequence     | 1,040 / 1,101 | 4,392 / 4,510 | 3,090 / 3,123 | 537 / 588 |  492 / 691 |
| Slow Gantt        | 1,035 / 1,108 | 4,395 / 4,448 | 3,076 / 3,131 | 441 / 560 |  474 / 588 |

Cold live includes the automated manual action on V1. Click-to-live excludes time before that action. Warm edits start after the previous live result and include the debounce. Do not subtract medians to reconstruct individual intervals.

The reference share replay passed all 30 trials on the unchanged artifact. Use `--reference-share=reports/v2-performance/reference-share.json` (SHA-256 `d3ae891420bfce83d41fdc569809b0704b3020a5ddf64dd4f1301dd268ec55b7`). The replay ran with concurrent verification work, so treat share latency as indicative only.

All 30 guide trials opened the wrong example. They are failures, not V1 speed samples. No browser errors or timeouts occurred. The original 15 warm share trials reused a document and are invalid; replace the entire share subset, not just the warm half, using the guarded replay in the protocol. Background disk activity affected later slow-profile cases after the three starters, particularly recovery and large libraries. Treat those timings as diagnostic only. See the [separate library experiment](V2_LIBRARY.md) for the isolated change.
