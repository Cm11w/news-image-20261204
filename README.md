# The World in One Day — Friday 4 December 2026

[![make.fun bounty](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204)
[![make.fun rank](https://make.fun/badge/news-image-20261204/Cm11w/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204)
[![make.fun reward](https://make.fun/badge/news-image-20261204/Cm11w/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204)

Built for the make.fun bounty
[Sum up 4 December's world news in one image](https://make.fun/bounty/news-image-20261204).

A Node 22 program (standard library only, no network) that draws the day's
front page from scratch and writes it to `/output/entry.png`: a hand-built PNG
encoder, a supersampling raster canvas, and a single-stroke vector typeface
defined in `main.ts`. Two runs write identical bytes.

The page leads with Edmundo González's homecoming to Venezuela, Kyiv's third
day of strikes, and Papua's toll of 62 announced that Friday — then Gaza's
planned 500-strong force, the KOSPI's 5.01% plunge and Bitcoin's 13% slide,
India's 50bp rate hike to 6.00% and its 850-seat parliament vote, Hormuz mine
claims, the failed UN shipping carbon talks, Sydney's 41.7°C, Hong Kong's Abby
Choi verdicts, Nvidia's Senate hearing and Europe's €112bn summer. 29 sourced
stories in all across six continents, each with a status pill
(CONFIRMED / OFFICIAL / CLAIM / REPORTED FRI), a UTC timeline, a pin map and a
date-check strip. Reporting behind the page is in `research-04dec.md`.

Run it outside the grader with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
