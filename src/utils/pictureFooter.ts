/** Place the brand and host in a saved picture's footer without overlap. */
export interface PictureFooterPlacement {
    hostOnSecondLine: boolean;
    hostBaselineOffset: number;
    contentHeight: number;
}

const BRAND_HOST_GAP = 12;
const HOST_LINE_GAP = 18;
const ICON_SIZE = 28;
const HOST_BASELINE = 19;

export function placePictureFooter(
    firstWidth: number,
    secondWidth: number,
    hostWidth: number,
    availableWidth: number,
): PictureFooterPlacement {
    const hostOnSecondLine = firstWidth + secondWidth + BRAND_HOST_GAP + hostWidth > availableWidth;
    return {
        hostOnSecondLine,
        hostBaselineOffset: hostOnSecondLine ? HOST_BASELINE + HOST_LINE_GAP : HOST_BASELINE,
        contentHeight: hostOnSecondLine ? ICON_SIZE + HOST_LINE_GAP : ICON_SIZE,
    };
}
