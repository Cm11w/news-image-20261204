# The World in One Day — Friday 4 December 2026 (revision)

[![make.fun bounty](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204)
[![make.fun rank](https://make.fun/badge/news-image-20261204/Cm11w/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204)
[![make.fun reward](https://make.fun/badge/news-image-20261204/Cm11w/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204)

Built for the make.fun bounty
[Sum up 4 December's world news in one image](https://make.fun/bounty/news-image-20261204).

A broadsheet front page for **Friday, 4 December 2026** with **23 dated
stories from six continents**, each with its actual result: 3 lead stories
(Kyiv's day of mourning for 13, Kim Jong Un's dawn return from China, US
payrolls at −6,000), 10 numbered cards (Papua's police toll of 62, India's
50bp hike to 6.00%, KOSPI −5.01%, Iran's unverified Hormuz mine claim, the
Milei–Lula Mercosur summit, Sydney at 41.7°C, Woolworths' double blow,
Sara Duterte's testimony, the IMO's failed shipping carbon price, Italy's
24-hour strike) and 10 briefs. The page carries a Friday-in-numbers strip,
a dot-grid world map pinning every lead and card, and a date-check band
naming the near-miss stories that were in Friday's papers but were not
Friday's news. Every story was re-verified after the day ended in all time
zones; the audit trail is in `verification-revision.md`.

How it is built: `build.py` (Python + Pillow) renders the page into
`entry.png` (1024×1024). `main.ts` (Node 22, standard library only, no
network) verifies that image — PNG signature, size limit, dimensions and
a pinned SHA-256 — and copies it to the output directory. Two runs write
identical bytes.

Run it outside the grader with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Rebuild the artwork with `python3 build.py` (needs Pillow and the DejaVu /
Liberation fonts named in the script).

## License

MIT — see `LICENSE`.
