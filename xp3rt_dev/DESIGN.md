# Xp3rt_Dev design guide

Idea: a precision flight plan that ends on a store listing.

- **Route**: eight waypoints, one per role, forking into two landing pads (Android, iOS). A waypoint glows amber while working, turns green when done.
- **Listing card**: white store-style card with icon, developer details and data statement, so you see what the public will see. No store logos or badges, no invented ratings.
- **Colours**: night `#070b14`, panel `#0f1626`, amber `#ffb23e` / `#ff8a3d`, green `#4ee08a`, red `#ff5a4d`.
- **Type**: Arial Narrow heavy for titles, monospace for waypoint labels, system font elsewhere.
- **Rogue Squadron mark**: an arrowhead of blocks. #7 is filled, #8 to #10 are outlines until built.
- **Your own screens**: plain text in, typed data model out; the same Material 3 list, form and totals for every screen, so large text and screen readers work.
- **Own code**: amber warning before the boxes, a live counter against the limits, and consent that resets whenever the code changes.
- All artwork is original. Motion stops when the system asks for reduced motion.
