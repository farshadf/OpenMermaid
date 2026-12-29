# V2-08 local library measurements

Chromium 149.0.7827.55, 1440 × 900, five fresh contexts per size and build. Run `pnpm performance:library` against each verified default artifact using the same script. Raw milliseconds and load samples are in [the fixture report](library-samples.json). The V1 reference uses application sources from 2666d43. The comparison isolates the 50-row change before merging the other V2 features. Rollback reference: a13c0c9.

| Median ms (V1 → candidate) | 1               | 100             | 1,000           |
| -------------------------- | --------------- | --------------- | --------------- |
| ready                      | 560.60 → 204.40 | 226.40 → 172.20 | 563.70 → 393.00 |
| list                       | 1.60 → 1.40     | 7.50 → 6.20     | 69.60 → 71.70   |
| construct                  | 10.10 → 8.80    | 24.00 → 18.10   | 196.20 → 20.60  |
| layout                     | 67.20 → 69.00   | 101.80 → 63.40  | 188.10 → 61.70  |
| journal                    | 0.37 → 0.35     | 0.40 → 0.44     | 0.28 → 0.30     |
| search                     | 22.60 → 31.80   | 24.90 → 35.40   | 56.90 → 21.00   |
| switch                     | — → —           | 14.80 → 12.20   | 22.30 → 19.30   |
| block                      | 2.90 → 2.40     | 4.80 → 3.70     | 14.40 → 13.40   |
| autosave                   | 673.60 → 575.20 | 569.90 → 575.60 | 576.20 → 576.60 |
| reopen                     | 278.10 → 89.40  | 123.40 → 101.70 | 369.80 → 221.00 |
| recovery                   | 224.80 → 73.00  | 165.40 → 117.60 | 660.20 → 171.80 |

The fixture mixes short sources and near-limit records. List and journal use the repository and recovery code separately from the UI. Construct measures first list creation to first observed row; layout includes the subsequent browser frames and automation overhead until ready. Block measures the input handler through the next microtask. Autosave includes its intentional delay. Recovery injects an interrupted journal after verifying a real saved edit and requires the recovered text and a cleared journal. Search targets a source-only marker on the last record, then selects it. A single document has no switch target.

All 30 cases passed. Keyboard activation and focus on the first newly shown item passed at 100 and 1,000 records. Results are noisy (the 1,000-record V1 startup outlier reached 5.7 seconds), especially for small libraries where search took longer on the candidate. Do not infer field percentiles or a universal speedup. At 1,000 records, row creation dominated database reads and synchronous recovery writes. Keep the existing schema, complete source search and immediate journal. Bound initial UI work to 50 documents, with keyboard-accessible increments. Reassess if repository cost overtakes UI work.
