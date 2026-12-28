/** ¿Se está escribiendo en un campo de texto? Entonces las teclas no son para el juego. */
export const isTyping = (e: KeyboardEvent) => e.target instanceof HTMLInputElement && e.target.type === 'text';
