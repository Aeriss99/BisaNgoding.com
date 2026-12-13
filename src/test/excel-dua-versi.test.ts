import { describe, expect, it } from 'vitest';
import { keRumusInggris, perluDuaVersi } from '../lib/excel';

describe('rumus Excel versi Inggris', () => {
  it('pemisah ; jadi , dan koma desimal jadi titik', () => {
    expect(keRumusInggris('=ROUND(2,345;2)')).toBe('=ROUND(2.345,2)');
    expect(keRumusInggris('=ROUNDUP(17810;-2)')).toBe('=ROUNDUP(17810,-2)');
    expect(keRumusInggris('=ROUND(x;n)')).toBe('=ROUND(x,n)');
    expect(keRumusInggris('=B2*1,3')).toBe('=B2*1.3');
  });
  it('teks dalam kutip dan alamat sel tidak diubah', () => {
    expect(keRumusInggris('=IF(B2>=75;"Lulus; bagus";"Ulang")')).toBe('=IF(B2>=75,"Lulus; bagus","Ulang")');
    expect(keRumusInggris('=ROUND(C2,2)')).toBe('=ROUND(C2,2)');
    expect(keRumusInggris('=SUM($B$2,5)')).toBe('=SUM($B$2,5)');
  });
  it('hanya rumus yang berbeda yang ditulis dua versi', () => {
    expect(perluDuaVersi('=B2*C2')).toBe(false);
    expect(perluDuaVersi('=SUM(B2:B5)')).toBe(false);
    expect(perluDuaVersi('AND(B2>=75;C2>=75)')).toBe(true);
    expect(perluDuaVersi('Ctrl+;')).toBe(false);
    expect(perluDuaVersi('Lunas;Belum;Batal')).toBe(false);
  });
});
