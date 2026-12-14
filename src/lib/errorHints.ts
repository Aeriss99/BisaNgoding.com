export const ERROR_HINTS: Record<string, string> = {
  // Pola yang lebih khusus ditaruh lebih dulu, karena yang pertama cocok yang dipakai.
  'possible lossy conversion from double to int':
    'Angka desimal (double) tidak bisa langsung disimpan ke int, karena angka di belakang koma akan hilang. Pakai variabel double, atau ubah dengan (int).',
  'possible lossy conversion':
    'Nilai dari tipe yang lebih besar tidak bisa langsung disimpan ke tipe yang lebih kecil. Pakai tipe yang cocok, atau ubah dengan casting.',
  'cannot be converted to String':
    'Variabel String hanya boleh diisi teks dalam tanda kutip. Kalau isinya angka, beri tanda kutip atau pakai tipe int/double.',
  'String cannot be converted to':
    'Teks (String) tidak bisa langsung disimpan ke variabel angka atau boolean. Hapus tanda kutipnya, atau ubah dengan Integer.parseInt.',
  'package system does not exist':
    'Java membedakan huruf besar dan kecil. Tulis System dengan S besar: System.out.println.',
  'does not exist':
    'Nama class atau package itu tidak dikenal. Cek huruf besar-kecil dan import-nya.',
  'not a statement':
    'Baris itu menghitung sesuatu tapi hasilnya tidak dipakai. Simpan ke variabel (x = x + 1;) atau cetak dengan println.',
  'cannot be dereferenced':
    'Tipe dasar seperti int dan double tidak punya method, jadi tidak bisa diberi titik. Method seperti length() hanya ada di object seperti String.',
  'no suitable method found':
    'Jumlah atau tipe isi kurung tidak cocok dengan method yang dipanggil. Cek berapa nilai yang diminta method itu.',
  'cannot be applied to given types':
    'Jumlah atau tipe isi kurung tidak cocok dengan method yang dipanggil. Bandingkan dengan daftar parameter method itu.',
  "')' expected": 'Ada kurung buka ( yang belum ditutup, atau ada tanda yang kurang di dalam kurung.',
  'illegal start of expression':
    'Ada tanda yang tidak pada tempatnya, sering karena kurung kurawal kurang atau kelebihan sebelum baris ini.',
  "'else' without 'if'": 'Ada else tanpa if di atasnya. Biasanya karena titik koma setelah if (...) atau kurung kurawal yang salah tempat.',
  'unreachable statement': 'Baris ini tidak mungkin dijalankan, misalnya ditulis setelah return atau break.',
  'invalid method declaration; return type required':
    'Method belum punya tipe kembalian (void, int, ...). Kalau maksudnya constructor, namanya harus sama persis dengan nama class.',
  'is abstract; cannot be instantiated': 'Class abstract tidak bisa dibuat object-nya dengan new. Buat object dari class anaknya.',
  'does not override abstract method':
    'Class ini belum mengisi semua abstract method dari induk atau interface-nya.',
  'has private access': 'Field atau method itu private, jadi hanya bisa dipakai dari dalam class-nya sendiri.',
  "';' expected":
    'Ada perintah yang belum diakhiri titik koma. Cek baris yang ditunjuk atau baris sebelumnya.',
  'cannot find symbol':
    'Java tidak mengenal nama itu. Cek salah ketik, huruf besar-kecil, atau apakah variabelnya sudah dibuat.',
  'incompatible types':
    'Tipe data tidak cocok dengan variabel atau nilai yang diminta.',
  'missing return statement':
    'Method yang punya tipe kembalian belum mengembalikan nilai di semua kemungkinan.',
  'class, interface, enum, or record expected':
    'Ada kurung kurawal yang kelebihan atau kurang.',
  'reached end of file while parsing':
    'Ada kurung kurawal { yang belum ditutup.',
  'unclosed string literal': 'Tanda kutip teks belum ditutup.',
  'might not have been initialized': 'Variabel dipakai sebelum diberi nilai.',
  'already defined': 'Nama variabel atau method yang sama dibuat dua kali.',
  'non-static': 'Method static mencoba memakai sesuatu yang bukan static.',
  'ArithmeticException: / by zero': 'Program membagi dengan nol.',
  ArrayIndexOutOfBoundsException:
    'Mengakses index array di luar batas. Ingat, index terakhir adalah panjang dikurangi 1.',
  NullPointerException:
    'Memakai object yang masih null (belum dibuat dengan new atau belum diisi).',
  NumberFormatException: 'Mengubah teks yang bukan angka menjadi angka.',
  InputMismatchException:
    'Scanner meminta angka tapi yang diberikan bukan angka.',
  NoSuchElementException:
    'Program meminta input lebih banyak dari yang tersedia.',
  StackOverflowError:
    'Method rekursif tidak pernah berhenti. Cek base case-nya.',
  ClassCastException:
    'Casting object ke tipe yang bukan tipe aslinya. Cek dengan instanceof dulu.',
};

export function getErrorHint(errorMessage: string): string | null {
  for (const [pattern, explanation] of Object.entries(ERROR_HINTS)) {
    if (errorMessage.includes(pattern)) {
      // For "non-static ... static context", we need a bit of a manual check if it's split
      if (pattern === 'non-static' && errorMessage.includes('static context')) {
        return explanation;
      }
      if (pattern !== 'non-static') {
        return explanation;
      }
    }
  }
  return null;
}
