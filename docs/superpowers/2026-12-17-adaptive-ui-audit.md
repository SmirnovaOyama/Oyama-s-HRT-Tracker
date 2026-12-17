# Adaptive UI audit (2026-12-17)

> Scope: the web app at `main` after 1.6.0, phone (393 × 852) and desktop
> (1440 × 900), light and dark, with seeded records (`design/readme/seed.js`).
> Tools: axe-core 4 (WCAG 2.0/2.1/2.2 A and AA plus best practice) and
> Playwright media emulation (`forcedColors: 'active'`, `contrast: 'more'`).
> The design rules this measures against are in
> [`design/system/README.md`](../../design/system/README.md).

The v3 system is careful about how the app looks at rest. What it did not cover
is what happens when the reader has asked their device for something else: a
contrast theme, more contrast, less transparency. That is where the app fell
furthest behind current practice, so that is what this change fixes.

## Fixed in this change

| #   | Finding                                                                                                                                                                                                                | Evidence                                                                                  | Fix                                                                                                               |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| A1  | In a Windows contrast theme the dose form's **Batch add switch disappears**, the **level scale loses every tick**, Save and Cancel turn into plain text, and the chosen chip, range and tab look the same as the rest. | Forced-colours screenshots of Overview and the dose form, light and dark system palettes. | `src/styles/adaptive.css`, `@media (forced-colors: active)`: edges in `ButtonText`, chosen things in `Highlight`. |
| A2  | A focused field in a dark contrast theme shows no focus: the ink stroke is a picture in near-black on a black page.                                                                                                    | Same screenshots, Dose field focused.                                                     | Fields become a border that thickens into `Highlight` on focus, without moving the text.                          |
| A3  | No answer to `prefers-contrast: more` or `prefers-reduced-transparency`.                                                                                                                                               | No rule for either in the CSS.                                                            | Token overrides for both themes: deeper muted text, 3:1 hairlines at 1px, deeper accent, solid glass.             |
| A4  | Accent text under 4.5:1: a selected chip (4.46), the header Cancel on its hover fill (4.28).                                                                                                                           | axe `color-contrast`, light.                                                              | `--accent-ink` light moves from `oklch(55.5% 0.118 38)` to `oklch(53.5% 0.115 38)`; the fill is unchanged.        |
| A5  | History's ester equivalent at 2.99:1 (`opacity-70` on muted text), and in English in every language ("雌二醇 eq: 3.06 mg").                                                                                            | axe `color-contrast`, light and dark; reading the code.                                   | A phrase per language (`dose.equivalent_e2`, `dose.equivalent_t`), in the row's muted ink. Shared page too.       |
| A6  | No `<main>` landmark, so a screen reader can't skip the sidebar; 15 to 20 regions of content outside any landmark per page.                                                                                            | axe `landmark-one-main`, `region`.                                                        | The page area (`.main-view`) is the `<main>`; the Overview's inner `<main>` became a `<div>`.                     |
| A7  | Every page reached with a back arrow (General and the other settings pages, Plan, Forecast…) had **no heading**: the title is a button.                                                                                | axe `page-has-heading-one`.                                                               | `PageHeader` wraps that button in an `h1`. The plan wizard's question is an `h2` under it on the Plan page.       |
| A8  | Native parts (scrollbars, autofill, native pickers) didn't follow the app's dark theme.                                                                                                                                | No `color-scheme` anywhere.                                                               | `color-scheme` set from `.light` / `.dark` on the root.                                                           |

After the change, axe reports nothing on Overview, History, the dose form, Labs,
Settings and General in either theme except `meta-viewport` (below).

## Left for a decision

These are real, but each one reverses something the maintainers chose on
purpose, or needs a design call. Listed in the order they matter to readers.

1. **Pinch zoom is off** (`user-scalable=no`, `touch-action`, and
   `utils/preventPinchZoom.ts`). axe flags it (WCAG 1.4.4). The reason in the
   code is sound for an installed app, and the Appearance scale is the
   in-app answer. A middle way: honour the system text size (iOS Dynamic Type
   through `font: -apple-system-body`, Android's font scale through `rem`) as
   the default `--ui-scale`, so nobody has to find the setting first.
2. **History spends a date heading on every dose.** With weekly injections
   each heading holds one row, so a phone shows five doses. Grouping by week
   or month, and saying the gap since the dose before ("7 days after the
   last"), would show adherence at a glance.
3. **The dose form's warning shouts.** Partly done with the dose form
   redesign (design/system/README.md "The dose form"): it is now a line in
   the text colour beside the alert mark, not a paragraph in the caution
   colour. The words themselves still say "Do NOT" in every pack; a calmer
   sentence is a wording change for each language.
4. **The dose form has two Cancels** (header and foot). The unlabelled `+`
   is gone: the way to keep a quick dose now says so in words.
5. **Wide Overview.** On a 1440px window the level scale runs 1300px and the
   heatmap sits alone at the top right of an empty column.
6. **The chart and the heatmap carry hex copies of the tokens**
   (`ResultChart.tsx`, `DoseHeatmap.tsx`), so the more-contrast palette
   doesn't reach their grid, axis or empty squares. Reading the tokens with
   `getComputedStyle` (or drawing with `var()` in the SVG) would let them
   follow it. A contrast theme leaves SVG as drawn, which is acceptable.
