# Angular Motion: media brief

Capture from the demo app. Put files in `media/` (git-ignored), then point the spec's `placeholder` entries at them with `file`, `title` and `description` (alt text).

| # | Where | What to capture | Format and size | Target file |
|---|---|---|---|---|
| 1 | Cover (`caseStudy.img`) | A grid of cards mid-stagger, captured from the demo. No text. | JPG/PNG, 2400×1500 (16:10) | `media/cover.jpg` |
| 2 | Block 3, full-width image | Demo grid animating in with stagger, then one card responding to hover and tap | MP4 (H.264), no audio, 1920×1080, 8–12 s loop, ≤ 8 MB; first frame works as a still | `media/demo-loop.mp4` |
| 3 | Block 17, image | Two boxes side by side moving the same distance in the same time: left with a Motion spring, right with a CSS `ease-out`. Label each. | MP4 (H.264), no audio, 1600×1000, 6–8 s loop, ≤ 8 MB | `media/spring-vs-css.mp4` |

When a CodePen or repo link exists, add a `BlockEmbed` after block 13 (CodePen `/embed/` URL) and consider replacing #3 with it.
