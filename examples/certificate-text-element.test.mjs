import test from 'node:test';
import assert from 'node:assert/strict';
import { CertificateTextElement } from './certificate-text-element.mjs';

test('layout values are detached while the injected font retains its identity', () => {
  class Font {
    #widthCalls = 0;
    widthOfTextAtSize(_text, size) { this.#widthCalls++; return size * 10; }
    calls() { return this.#widthCalls; }
  }
  const layout = { minFontSize: 8, maxFontSize: 20, maxWidth: 100 };
  const font = new Font(), sizes = [];
  const page = { drawText(text, { size }) { assert.equal(text, 'certificate'); sizes.push(size); } };
  const element = new CertificateTextElement(' certificate ', layout, font);
  element.draw(page); layout.maxWidth = 20; element.draw(page);
  assert.deepEqual(sizes, [10, 10]);
  assert.equal(font.calls(), 2);
});

test('layout validates bounds, clamps size and handles zero-width text', () => {
  const layout = { minFontSize: 8, maxFontSize: 20, maxWidth: 100 };
  const font = { widthOfTextAtSize(_text, size) { return size * 100; } };
  assert.throws(() => new CertificateTextElement(' ', layout, font));
  for (const invalid of [{ ...layout, minFontSize: -1 }, { ...layout, maxWidth: NaN },
    { ...layout, minFontSize: 21 }]) {
    assert.throws(() => new CertificateTextElement('x', invalid, font));
  }
  const sizes = [], page = { drawText(_text, { size }) { sizes.push(size); } };
  new CertificateTextElement('x', layout, font).draw(page);
  new CertificateTextElement('x', layout, { widthOfTextAtSize() { return 0; } }).draw(page);
  assert.deepEqual(sizes, [8, 20]);
});
