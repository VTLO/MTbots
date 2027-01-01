# Design — MTbots all-in-one

- **Chrome:** the devtools window of the MTbots (three dots, `about:blank#tab`), one tab per bot in PreTrained order.
- **Palette:** night `#05060a`; each bot keeps its accent (`src/bots.js`); red and magenta for the pipeline and the Rogue Squadron.
- **Motion:** launch galaxy that bursts into blocks, then the banner bumps into place (tap to skip, ✦ to replay); warp star field; tilting cards with orbiting borders; a lit chain with block bursts. All of it stops with "reduce motion", and the sky pauses while a bot is open.
- **Isolation:** each bot runs untouched in its own frame, loaded on first use. Its styles and scripts cannot collide with the hub.
- **Honesty:** the chain is labelled a preview, empty seats say "not built yet", skipped and failed steps are shown as such.
