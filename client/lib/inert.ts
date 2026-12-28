/** Out of reach for the keyboard, the finger and screen readers. React 18 does not know the attribute by name yet. */
export const inertIf = (away: boolean) => (away ? ({ inert: '' } as Record<string, string>) : {});
