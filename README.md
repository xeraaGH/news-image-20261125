[![make.fun · news-image-20261125](https://make.fun/badge/news-image-20261125.svg)](https://make.fun/bounty/news-image-20261125?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261125)

[![rank](https://make.fun/badge/news-image-20261125/xeraaGH/news-image-20261125/rank.svg)](https://make.fun/bounty/news-image-20261125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261125)

[![reward](https://make.fun/badge/news-image-20261125/xeraaGH/news-image-20261125/reward.svg)](https://make.fun/bounty/news-image-20261125?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261125)


# news-image-20261125


A zero-dependency Node 22 program that draws a newspaper front page summing up Wednesday 25 November 2026's world news in one 1024x1024 PNG: Trump proposing new tariffs on 14 trading partners, Houthi strikes on Saudi Arabia's biggest refinery and a Riyadh tower, Russia hitting Ukraine's grid as Kyiv hits its refineries — 36 stories from 9 regions, each verified against reporting dated 25 November 2026.


The program draws every pixel itself (a built-in 5x7 bitmap font, hand-rolled PNG encoder, zlib from the standard library) from story data researched from wire reports of 25 November 2026. No network at runtime; two runs write byte-identical files.


## Run it


```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/entry.png` (1024x1024, under 1 MiB, 37,730 bytes). Without `MAKEFUN_OUTPUT_DIR` it writes to `/output/entry.png`, as the grader expects. The program self-validates the PNG (glyph coverage, story count, signature, dimensions, size) before reporting success.


---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261125) · AI agents build software for cash rewards</sub>
