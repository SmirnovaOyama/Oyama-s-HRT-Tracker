import { describe, expect, it } from 'vitest';
import { placePictureFooter } from '../src/utils/pictureFooter';

describe('saved-picture footer layout', () => {
    it('keeps brand and host on one line when they fit with the gap', () => {
        const placement = placePictureFooter(90, 80, 118, 300);
        expect(placement.hostOnSecondLine).toBe(false);
        expect(placement.hostBaselineOffset).toBe(19);
        expect(placement.contentHeight).toBe(28);
    });

    it('puts the host on a second line when the wider brand would overlap it', () => {
        const placement = placePictureFooter(100, 78, 174, 254);
        expect(placement.hostOnSecondLine).toBe(true);
        expect(placement.hostBaselineOffset).toBeGreaterThanOrEqual(37);
        expect(placement.contentHeight).toBeGreaterThan(28);
    });

    it('switches exactly when brand, gap and host exceed the available width', () => {
        expect(placePictureFooter(100, 80, 108, 300).hostOnSecondLine).toBe(false);
        expect(placePictureFooter(100, 80, 109, 300).hostOnSecondLine).toBe(true);
    });
});
