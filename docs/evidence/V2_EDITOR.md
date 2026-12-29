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

## V2 candidate measurements

Manifest `a50fd565e03836136236595791eb1c7d7121ac5a4d5055edca6e9c48f3f06322`.
The process at `adab1ebe` stopped after 262 observations. Use all 240 completed phone
and desktop trials. A first slow replay at `8d8416d` paused after 78 observations.
The slow rows below are provisional from that replay. Do not combine interrupted slow
observations. A complete replacement profile is required for the release comparison.
Each row below uses five cold and five warm samples. Visible includes a matching static
example when available; live requires the interactive SVG. Only new workspaces below
need a manual action. Other launches start automatically.

| Profile / case    | Cold source | Cold visible |   Cold live | Click to live | Warm edit | Warm burst |
| ----------------- | ----------: | -----------: | ----------: | ------------: | --------: | ---------: |
| phone flowchart   |   202 / 377 |    287 / 438 |   559 / 959 |             — | 114 / 949 |  114 / 757 |
| phone sequence    |   165 / 192 |    212 / 238 |   443 / 475 |             — | 144 / 197 |  106 / 165 |
| phone gantt       |   169 / 271 |    230 / 316 |   467 / 880 |             — | 101 / 113 |  103 / 152 |
| phone guide       |   168 / 279 |    249 / 369 |   579 / 675 |             — |         — |          — |
| phone new         |   106 / 122 |    561 / 583 |   561 / 583 |     394 / 417 |         — |          — |
| desktop flowchart |   233 / 664 |    340 / 945 |  912 / 2546 |             — | 223 / 303 |  190 / 477 |
| desktop sequence  |   262 / 682 |    342 / 810 |  675 / 1044 |             — | 173 / 296 |  183 / 216 |
| desktop gantt     |   126 / 176 |    195 / 397 |   404 / 556 |             — | 149 / 155 |  156 / 187 |
| desktop guide     |   145 / 168 |    192 / 243 |   513 / 618 |             — |         — |          — |
| desktop new       |   113 / 147 |    574 / 747 |   574 / 747 |     405 / 559 |         — |          — |
| slow flowchart    | 1064 / 1247 |  1265 / 1442 | 4179 / 4319 |             — | 488 / 629 |  635 / 701 |
| slow sequence     | 1063 / 1074 |  1264 / 1368 | 4108 / 4283 |             — | 344 / 460 |  330 / 746 |
| slow gantt        | 1042 / 1092 |  1204 / 1309 | 3966 / 4568 |             — | 329 / 364 |  311 / 369 |
| slow guide        | 1001 / 1013 |  1191 / 1250 | 4259 / 4583 |             — |         — |          — |
| slow new          |   871 / 935 |  4330 / 4381 | 4330 / 4381 |   3171 / 3239 |         — |          — |

Phone starter medians met the 1,000 ms source, 2,000 ms interactive and 200 ms update
objectives. Source itself was slower by 77, 17 and 13 ms respectively. Automatic launch
cut time to live by 190, 251 and 202 ms versus the scripted V1 click; this measures the
whole workflow, not just renderer speed. Phone flowchart warm outliers reached 949 and
757 ms. Desktop flowchart regressed from 745 to 912 ms live and missed the edit target
at 223 ms. Desktop sequence live rose 12 ms. All throttled starter medians improved for
live and warm edits but still exceeded 2 seconds and 200 ms. The retained full renderer
misses the prototype transfer budget; see [the decision](../RENDERER_EXPERIMENT.md).
Host contention varied. Repeat outliers under controlled load before drawing causal conclusions.

[Reference and controls](editor-reference.tar.gz) includes the two V1 raw reports plus
three independent V2 Gantt controls. Cold source was 470 ms normally and 425 ms with
a 1,500 ms renderer delay; live moved from 2,022 to 8,500 ms. This was a loaded machine,
not a calibrated estimate of the delay. Hiding SVG timed out both cold and warm even
with source ready. Keep these one-pair sensitivity checks out of the comparison.
