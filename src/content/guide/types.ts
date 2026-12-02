/** The Markdown alert family: `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`,
 *  `[!WARNING]`, `[!CAUTION]`. `warn` blocks default to `warning`; content
 *  that needs a softer or harsher register can say which one it is. */
export type GuideCalloutKind = 'note' | 'tip' | 'important' | 'warning' | 'caution';

export type GuideBlock =
    | { type: 'p'; text: string }
    | { type: 'ul'; items: string[] }
    | { type: 'ol'; items: string[] }
    | { type: 'quote'; text: string }
    | { type: 'warn'; kind?: GuideCalloutKind; text: string }
    | { type: 'callout'; kind: GuideCalloutKind; title?: string; text: string }
    /** Display math. `text` is a LaTeX expression rendered by KaTeX; the
     *  optional caption is plain prose and is not part of the formula. */
    | { type: 'math'; text: string; caption?: string }
    /** A Mermaid diagram. `code` is the diagram source; the optional caption
     *  is plain prose and is not part of the diagram. */
    | { type: 'mermaid'; code: string; caption?: string };

export interface GuideSection {
    id: string;
    title: string;
    level: 'basic' | 'advanced' | 'extended';
    blocks: GuideBlock[];
}

export interface GuideContent {
    title: string;
    contentsLabel: string;
    disclaimerTitle: string;
    disclaimer: string[];
    intro: string;
    basicHeading: string;
    advancedHeading: string;
    advancedNote: string;
    extendedHeading: string;
    extendedNote: string;
    sections: GuideSection[];
}
