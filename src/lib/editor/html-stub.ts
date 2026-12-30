// Stands in for @codemirror/lang-html, which the markdown mode loads for HTML inside markdown. Wiki pages
// are markdown, and raw HTML in them shows as text, so the editor leaves it out (see vite.config.ts).
export const html = () => ({ support: [], language: { parser: undefined } });
export const htmlCompletionSource = () => null;
