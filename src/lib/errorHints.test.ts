import { describe, it, expect } from 'vitest';
import { getErrorHint } from './errorHints';

describe('getErrorHint', () => {
  it('matches correct pattern for semicolon', () => {
    const hint = getErrorHint(
      'Main.java:5: error: \';\' expected\n    System.out.println("Halo")\n                              ^'
    );
    expect(hint).toContain('titik koma');
  });

  it('matches non-static static context correctly', () => {
    const hint = getErrorHint(
      'Main.java:6: error: non-static method sayHello() cannot be referenced from a static context'
    );
    expect(hint).toContain('bukan static');
  });

  it('returns null for unknown error', () => {
    const hint = getErrorHint('java.lang.UnknownError: Something bad happened');
    expect(hint).toBeNull();
  });

  it('pesan sesuai kesalahan sebenarnya (javac asli)', () => {
    expect(getErrorHint('Main.java:3: error: incompatible types: possible lossy conversion from double to int')).toContain('desimal');
    expect(getErrorHint('Main.java:3: error: incompatible types: int cannot be converted to String')).toContain('tanda kutip');
    expect(getErrorHint('Main.java:3: error: incompatible types: String cannot be converted to int')).toContain('parseInt');
    expect(getErrorHint('Main.java:3: error: package system does not exist')).toContain('System dengan S besar');
    expect(getErrorHint('Main.java:3: error: not a statement')).toContain('tidak dipakai');
    expect(getErrorHint('Main.java:3: error: int cannot be dereferenced')).toContain('tidak punya method');
    expect(getErrorHint('Main.java:3: error: no suitable method found for max(int)')).toContain('Jumlah atau tipe');
  });
});
