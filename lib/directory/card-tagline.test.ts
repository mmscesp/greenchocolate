import { describe, expect, it } from 'vitest';
import { cleanCardTagline } from './card-tagline';

describe('cleanCardTagline', () => {
  it('drops a trailing rank sentence in every locale', () => {
    expect(cleanCardTagline("Stylish El Born club with DJ sessions. 21+ only. Ranked #7 of 50 in SCM's 2026 index.")).toBe(
      'Stylish El Born club with DJ sessions. 21+ only.'
    );
    expect(cleanCardTagline('Club de diseño en El Raval. Puesto 1 de 50 en el índice SCM de Barcelona 2026.')).toBe('Club de diseño en El Raval.');
    expect(cleanCardTagline('Gemütlicher Club in Gràcia. Platz 12 im SCM-Index 2026.')).toBe('Gemütlicher Club in Gràcia.');
  });

  it('keeps text without a rank, and never returns an empty string', () => {
    expect(cleanCardTagline('Quiet lounge near the beach.')).toBe('Quiet lounge near the beach.');
    expect(cleanCardTagline('  ')).toBeNull();
    expect(cleanCardTagline(null)).toBeNull();
  });
});
