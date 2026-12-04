export class CertificateTextElement {
  #text;
  #layout;
  #font;

  constructor(text, layout, font) {
    if (typeof text !== 'string' || !text.trim()) throw new Error('text is required');
    const { minFontSize, maxFontSize, maxWidth } = layout;
    if (![minFontSize, maxFontSize, maxWidth].every(value => Number.isFinite(value) && value > 0) ||
        minFontSize > maxFontSize) throw new Error('invalid layout');
    if (typeof font?.widthOfTextAtSize !== 'function') throw new Error('font collaborator required');
    this.#text = text.trim();
    this.#layout = { minFontSize, maxFontSize, maxWidth }; // Own primitive values, never the caller's bag.
    this.#font = font; // Intentionally share the behavioral collaborator.
  }

  draw(page) { // A borrowed per-draw resource, kept alive by its caller.
    page.drawText(this.#text, { size: this.#resolveFontSize() });
  }

  #resolveFontSize() {
    const { minFontSize, maxFontSize, maxWidth } = this.#layout;
    const width = this.#font.widthOfTextAtSize(this.#text, maxFontSize);
    if (!Number.isFinite(width) || width < 0) throw new Error('invalid font width');
    return width === 0 ? maxFontSize : Math.max(minFontSize, Math.min(maxFontSize, maxWidth * maxFontSize / width));
  }
}
