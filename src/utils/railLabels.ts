/** What is written under the target band on the level scale (LevelRail). */
export interface RailLabel {
    text: string;
    /** Where its middle goes, from 0 to 1 along the scale. */
    at: number;
}

/** The width of one figure, a little generously: 13px at the normal text size. */
const FIGURE_PX = 8;

/**
 * The band's two limits, each under its own place, or one "150–170" under the
 * middle of the band where the two would run into each other. `width` is the
 * scale's, in px at the normal text size, and 0 while it is not known yet.
 */
export function bandLabels(low: RailLabel, high: RailLabel, width: number): RailLabel[] {
    // A figure's width between them, or 288 and 433 would read as one number.
    const needed = ((low.text.length + high.text.length) / 2 + 1) * FIGURE_PX;
    if (width === 0 || (high.at - low.at) * width >= needed) return [low, high];
    const text = low.text === high.text ? low.text : `${low.text}–${high.text}`;
    // Not past either end of the scale, which on a phone is near the screen's edge.
    const half = Math.min(0.5, (text.length * FIGURE_PX) / 2 / width);
    return [{ text, at: Math.min(1 - half, Math.max(half, (low.at + high.at) / 2)) }];
}
