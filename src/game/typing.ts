/** Is the user typing in a text field? Then the keys are not for the game. */
export const isTyping = (e: KeyboardEvent) => e.target instanceof HTMLInputElement && e.target.type === 'text';
