import { safeReturnUrl } from './return-url';

describe('safeReturnUrl (contra open redirect)', () => {
  it('aceita caminhos do próprio app', () => {
    expect(safeReturnUrl('/equipes/abc?aba=ideias')).toBe('/equipes/abc?aba=ideias');
    expect(safeReturnUrl('/sobre')).toBe('/sobre');
  });

  it.each([
    null,
    '',
    'https://site-falso.com',
    '//site-falso.com',
    '/\\site-falso.com',
    '/%0a//site-falso.com\\x',
    'javascript:alert(1)',
    'equipes',
    '/entrar?returnUrl=/equipes',
  ])('recusa %s e volta para /equipes', (value) => {
    expect(safeReturnUrl(value)).toBe('/equipes');
  });
});
