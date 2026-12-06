/**
 * Bantuan mengetik Java seperti IntelliJ untuk modul Java setelah Java Dasar (permintaan Lingga 7 Des):
 * saran otomatis, template (sout, psvm, fori, iter, ...), dan tanda salah huruf besar/kecil.
 * Semua analisis memakai teks saja (tanpa compiler), jadi cepat dan bisa jalan di HP.
 */
import { createContext } from 'react';
import { keymap } from '@codemirror/view';
import { Prec, type Extension } from '@codemirror/state';
import { javaLanguage } from '@codemirror/lang-java';
import { syntaxTree } from '@codemirror/language';
import {
  acceptCompletion,
  snippetCompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from '@codemirror/autocomplete';
import { linter, type Diagnostic } from '@codemirror/lint';

/** true: editor Java di materi ini memakai bantuan seperti IntelliJ. Diisi halaman materi. */
export const EditorPintar = createContext(false);

/** Java Dasar dan Proyek Todolist tetap polos supaya pemula terbiasa mengetik sendiri. */
const MODUL_POLOS = new Set(['dasar', 'java-dasar', 'java-dasar-todolist']);

export function editorPintarUntuk(courseId: string | undefined, moduleId: string | undefined): boolean {
  return (courseId ?? 'java') === 'java' && !!moduleId && !MODUL_POLOS.has(moduleId);
}

// ───────────────────────── data

const KATA_KUNCI = [
  'abstract', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'continue', 'default', 'do', 'double',
  'else', 'enum', 'extends', 'final', 'finally', 'float', 'for', 'if', 'implements', 'import', 'instanceof', 'int',
  'interface', 'long', 'new', 'null', 'package', 'private', 'protected', 'public', 'record', 'return', 'short',
  'static', 'super', 'switch', 'synchronized', 'this', 'throw', 'throws', 'true', 'false', 'try', 'var', 'void',
  'volatile', 'while', 'yield', 'sealed', 'permits',
];

const OBJECT = ['equals(Object o) boolean', 'hashCode() int', 'toString() String', 'getClass() Class'];
const STRING = [
  'length() int', 'charAt(int index) char', 'equals(Object o) boolean', 'equalsIgnoreCase(String s) boolean',
  'isEmpty() boolean', 'isBlank() boolean', 'contains(CharSequence s) boolean', 'startsWith(String s) boolean',
  'endsWith(String s) boolean', 'indexOf(String s) int', 'lastIndexOf(String s) int', 'substring(int begin) String',
  'substring(int begin, int end) String', 'toUpperCase() String', 'toLowerCase() String', 'trim() String',
  'strip() String', 'replace(CharSequence a, CharSequence b) String', 'split(String regex) String[]',
  'repeat(int n) String', 'chars() IntStream', 'toCharArray() char[]', 'compareTo(String s) int', 'matches(String regex) boolean',
  'formatted(Object... args) String', 'lines() Stream<String>',
];
const SB = ['append(Object o) StringBuilder', 'insert(int i, Object o) StringBuilder', 'reverse() StringBuilder', 'length() int', 'charAt(int i) char', 'deleteCharAt(int i) StringBuilder', 'setLength(int n) void', 'toString() String'];
const KOLEKSI = ['size() int', 'isEmpty() boolean', 'contains(Object o) boolean', 'add(E e) boolean', 'remove(Object o) boolean', 'clear() void', 'stream() Stream<E>', 'forEach(Consumer action) void', 'iterator() Iterator<E>', 'addAll(Collection c) boolean', 'removeIf(Predicate p) boolean'];
const LIST = [...KOLEKSI, 'get(int index) E', 'set(int index, E e) E', 'add(int index, E e) void', 'remove(int index) E', 'indexOf(Object o) int', 'sort(Comparator c) void', 'subList(int from, int to) List<E>', 'getFirst() E', 'getLast() E'];
const MAP = ['get(Object key) V', 'put(K key, V value) V', 'getOrDefault(Object key, V def) V', 'containsKey(Object key) boolean', 'containsValue(Object v) boolean', 'remove(Object key) V', 'size() int', 'isEmpty() boolean', 'keySet() Set<K>', 'values() Collection<V>', 'entrySet() Set<Map.Entry<K,V>>', 'putIfAbsent(K key, V value) V', 'merge(K key, V value, BiFunction f) V', 'computeIfAbsent(K key, Function f) V', 'forEach(BiConsumer action) void', 'clear() void'];
const OPTIONAL = ['isPresent() boolean', 'isEmpty() boolean', 'get() T', 'orElse(T other) T', 'orElseThrow() T', 'orElseGet(Supplier s) T', 'map(Function f) Optional', 'filter(Predicate p) Optional', 'ifPresent(Consumer c) void'];
const STREAM = ['filter(Predicate p) Stream', 'map(Function f) Stream', 'mapToInt(ToIntFunction f) IntStream', 'sorted() Stream', 'sorted(Comparator c) Stream', 'distinct() Stream', 'limit(long n) Stream', 'skip(long n) Stream', 'forEach(Consumer c) void', 'collect(Collector c) R', 'toList() List', 'count() long', 'anyMatch(Predicate p) boolean', 'allMatch(Predicate p) boolean', 'noneMatch(Predicate p) boolean', 'findFirst() Optional', 'reduce(T id, BinaryOperator op) T', 'sum() int', 'average() OptionalDouble', 'max(Comparator c) Optional', 'min(Comparator c) Optional'];
const SCANNER = ['nextLine() String', 'next() String', 'nextInt() int', 'nextDouble() double', 'nextLong() long', 'nextBoolean() boolean', 'hasNext() boolean', 'hasNextLine() boolean', 'hasNextInt() boolean', 'close() void'];

/** Method milik object berdasarkan tipenya (tipe tanpa generic). */
const METHOD_TIPE: Record<string, string[]> = {
  String: STRING, StringBuilder: SB,
  List: LIST, ArrayList: LIST, LinkedList: LIST, Collection: KOLEKSI, Set: KOLEKSI, HashSet: KOLEKSI, TreeSet: KOLEKSI, LinkedHashSet: KOLEKSI,
  Map: MAP, HashMap: MAP, TreeMap: MAP, LinkedHashMap: MAP,
  Optional: OPTIONAL, Stream: STREAM, IntStream: STREAM, Scanner: SCANNER,
  Integer: ['intValue() int', 'compareTo(Integer o) int'], Double: ['doubleValue() double', 'intValue() int'],
};

/** Anggota statis yang dipanggil lewat nama class. */
const STATIS: Record<string, string[]> = {
  System: ['out PrintStream', 'err PrintStream', 'in InputStream', 'currentTimeMillis() long', 'nanoTime() long', 'exit(int status) void', 'lineSeparator() String'],
  'System.out': ['println(Object x) void', 'print(Object x) void', 'printf(String format, Object... args) PrintStream'],
  'System.err': ['println(Object x) void', 'print(Object x) void'],
  Math: ['max(a, b)', 'min(a, b)', 'abs(a)', 'pow(double a, double b) double', 'sqrt(double a) double', 'round(double a) long', 'floor(double a) double', 'ceil(double a) double', 'random() double', 'PI double'],
  String: ['valueOf(Object o) String', 'format(String format, Object... args) String', 'join(CharSequence sep, Iterable items) String'],
  Integer: ['parseInt(String s) int', 'valueOf(int i) Integer', 'MAX_VALUE int', 'MIN_VALUE int', 'toString(int i) String', 'compare(int a, int b) int'],
  Double: ['parseDouble(String s) double', 'valueOf(double d) Double', 'MAX_VALUE double'],
  Long: ['parseLong(String s) long', 'valueOf(long l) Long', 'MAX_VALUE long'],
  Boolean: ['parseBoolean(String s) boolean'],
  Character: ['isDigit(char c) boolean', 'isLetter(char c) boolean', 'isUpperCase(char c) boolean', 'toUpperCase(char c) char', 'toLowerCase(char c) char'],
  Arrays: ['toString(array) String', 'sort(array) void', 'asList(T... a) List<T>', 'stream(array) Stream', 'fill(array, value) void', 'copyOf(array, int n)', 'equals(a, b) boolean'],
  Collections: ['sort(List list) void', 'reverse(List list) void', 'max(Collection c) T', 'min(Collection c) T', 'unmodifiableList(List list) List', 'emptyList() List', 'shuffle(List list) void'],
  List: ['of(E... items) List<E>', 'copyOf(Collection c) List<E>'],
  Set: ['of(E... items) Set<E>'],
  Map: ['of(K k, V v, ...) Map<K,V>', 'entry(K k, V v) Map.Entry<K,V>'],
  Objects: ['equals(Object a, Object b) boolean', 'hash(Object... values) int', 'requireNonNull(T obj) T', 'isNull(Object o) boolean', 'toString(Object o) String'],
  Optional: ['of(T value) Optional<T>', 'ofNullable(T value) Optional<T>', 'empty() Optional<T>'],
  Stream: ['of(T... values) Stream<T>', 'iterate(T seed, UnaryOperator f) Stream<T>'],
  Collectors: ['toList() Collector', 'toSet() Collector', 'joining(CharSequence sep) Collector', 'groupingBy(Function f) Collector', 'counting() Collector', 'toMap(Function k, Function v) Collector'],
  LocalDate: ['now() LocalDate', 'of(int y, int m, int d) LocalDate', 'parse(CharSequence text) LocalDate'],
  LocalDateTime: ['now() LocalDateTime', 'of(int y, int m, int d, int h, int min) LocalDateTime', 'parse(CharSequence text) LocalDateTime'],
  Duration: ['ofSeconds(long s) Duration', 'ofMinutes(long m) Duration', 'between(Temporal a, Temporal b) Duration'],
  Thread: ['sleep(long millis) void', 'currentThread() Thread'],
};

const TIPE_UMUM = [
  'String', 'StringBuilder', 'Object', 'System', 'Math', 'Integer', 'Long', 'Double', 'Float', 'Boolean', 'Character', 'Byte', 'Short',
  'Scanner', 'List', 'ArrayList', 'LinkedList', 'Map', 'HashMap', 'TreeMap', 'LinkedHashMap', 'Set', 'HashSet', 'TreeSet', 'LinkedHashSet',
  'Collection', 'Collections', 'Arrays', 'Iterator', 'Comparator', 'Comparable', 'Iterable', 'Objects', 'Optional', 'Stream', 'IntStream', 'Collectors',
  'Function', 'Predicate', 'Supplier', 'Consumer', 'BiFunction', 'Runnable', 'Thread', 'Exception', 'RuntimeException',
  'IllegalArgumentException', 'IllegalStateException', 'NullPointerException', 'IndexOutOfBoundsException', 'NumberFormatException',
  'IOException', 'LocalDate', 'LocalDateTime', 'LocalTime', 'Duration', 'BigDecimal', 'Files', 'Path', 'Override', 'FunctionalInterface',
];

// ───────────────────────── template IntelliJ

export const TEMPLATE: { label: string; detail: string; isi: string }[] = [
  { label: 'sout', detail: 'System.out.println', isi: 'System.out.println(${});' },
  { label: 'souf', detail: 'System.out.printf', isi: 'System.out.printf("${}%n"${});' },
  { label: 'serr', detail: 'System.err.println', isi: 'System.err.println(${});' },
  { label: 'psvm', detail: 'method main', isi: 'public static void main(String[] args) {\n\t${}\n}' },
  { label: 'main', detail: 'method main', isi: 'public static void main(String[] args) {\n\t${}\n}' },
  { label: 'fori', detail: 'for dengan indeks', isi: 'for (int ${i} = 0; ${i} < ${batas}; ${i}++) {\n\t${}\n}' },
  { label: 'iter', detail: 'for-each', isi: 'for (${Tipe} ${item} : ${koleksi}) {\n\t${}\n}' },
  { label: 'ifn', detail: 'if (x == null)', isi: 'if (${x} == null) {\n\t${}\n}' },
  { label: 'inn', detail: 'if (x != null)', isi: 'if (${x} != null) {\n\t${}\n}' },
  { label: 'psf', detail: 'public static final', isi: 'public static final ' },
  { label: 'prsf', detail: 'private static final', isi: 'private static final ' },
  { label: 'tryc', detail: 'try-catch', isi: 'try {\n\t${}\n} catch (${Exception} e) {\n\t${}\n}' },
];

// ───────────────────────── analisis teks

/** Ganti isi string, karakter, dan komentar dengan spasi supaya posisi tetap sama. */
export function kosongkanTeks(kode: string): string {
  return kode.replace(/"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (m) =>
    m.replace(/[^\n]/g, ' ')
  );
}

/** Nama yang dideklarasikan di kode: class, variabel, parameter, field, dan method. */
export function namaDeklarasi(kode: string) {
  const bersih = kosongkanTeks(kode);
  const kelas = new Set<string>();
  const variabel = new Map<string, string>(); // nama -> tipe (tanpa generic)
  const method = new Set<string>();
  for (const m of bersih.matchAll(/\b(?:class|interface|enum|record)\s+([A-Za-z_]\w*)/g)) kelas.add(m[1]);
  for (const m of bersih.matchAll(/\b([A-Za-z_][\w.]*)\s*(?:<[^<>;(){}]*(?:<[^<>;(){}]*>[^<>;(){}]*)*>)?\s*(?:\[\s*\])*\s+([A-Za-z_]\w*)\s*(?=[=;,):])/g)) {
    if (KATA_KUNCI.includes(m[1]) && !['int', 'long', 'double', 'float', 'boolean', 'char', 'byte', 'short', 'var'].includes(m[1])) continue;
    if (!variabel.has(m[2])) variabel.set(m[2], m[1].split('.').pop()!);
  }
  for (const m of bersih.matchAll(/\b[A-Za-z_][\w<>,\s[\]]*?\s+([a-z_]\w*)\s*\([^()]*\)\s*(?:throws\s+[\w.,\s]+)?\{/g)) {
    if (!KATA_KUNCI.includes(m[1])) method.add(m[1]);
  }
  // parameter lambda: x -> ..., (a, b) -> ...
  for (const m of bersih.matchAll(/\(?\s*([a-z_]\w*(?:\s*,\s*[a-z_]\w*)*)\s*\)?\s*->/g)) {
    for (const n of m[1].split(',')) if (!variabel.has(n.trim())) variabel.set(n.trim(), '');
  }
  return { kelas, variabel, method };
}

function keCompletion(isi: string, jenis: 'method' | 'property'): Completion {
  // 'nama(param) Tipe' atau 'nama Tipe'
  const m = /^(\w+)(\([^)]*\))?\s*(.*)$/.exec(isi)!;
  const nama = m[1];
  const adaParam = !!m[2] && m[2] !== '()';
  if (m[2] !== undefined) {
    return snippetCompletion(adaParam ? `${nama}(\${})` : `${nama}()`, { label: nama, detail: `${m[2]} ${m[3]}`.trim(), type: 'method', boost: 1 });
  }
  return { label: nama, detail: m[3], type: jenis === 'method' ? 'method' : 'property' };
}

/** Ekspresi tepat di depan titik: System.out, nama, "teks", new Scanner(...), dll. */
function penerimaSebelumTitik(teks: string): string {
  const m = /([A-Za-z_][\w]*(?:\.[A-Za-z_]\w*)*|\)|"|\])\s*\.\s*$/.exec(teks);
  return m ? m[1] : '';
}

/** Daftar saran untuk posisi kursor. Dipakai editor dan test. */
export function saranJava(context: CompletionContext): CompletionResult | null {
  const sebelum = context.state.sliceDoc(Math.max(0, context.pos - 400), context.pos);
  const kata = context.matchBefore(/[A-Za-z_]\w*/);
  const dariKata = kata ? kata.from : context.pos;
  const teksSebelumKata = sebelum.slice(0, sebelum.length - (context.pos - dariKata));

  // Jangan menyarankan di dalam string atau komentar.
  const simpul = syntaxTree(context.state).resolveInner(context.pos, -1);
  for (let n: typeof simpul | null = simpul; n; n = n.parent) {
    if (/String|Comment|Character|TextBlock/.test(n.name)) return null;
  }

  const kode = context.state.doc.toString();
  const { kelas, variabel, method } = namaDeklarasi(kode);

  // Setelah titik: anggota object atau class.
  if (/\.\s*$/.test(teksSebelumKata)) {
    const penerima = penerimaSebelumTitik(teksSebelumKata);
    let daftar: string[] = [];
    if (STATIS[penerima]) daftar = STATIS[penerima];
    else if (penerima === '"') daftar = STRING;
    else if (variabel.has(penerima) && METHOD_TIPE[variabel.get(penerima)!]) daftar = [...METHOD_TIPE[variabel.get(penerima)!], ...OBJECT];
    else if (/\.(stream|filter|map|sorted|distinct|limit|skip)$/.test(penerima)) daftar = STREAM;
    else daftar = [...OBJECT];
    const opsi: Completion[] = daftar.map((d) => keCompletion(d, 'method'));
    // Method buatan sendiri (class milik pengguna) juga ditawarkan.
    if (!STATIS[penerima]) for (const nama of method) opsi.push(snippetCompletion(`${nama}(\${})`, { label: nama, detail: 'method di kodemu', type: 'method' }));
    return { from: dariKata, options: opsi, validFor: /^\w*$/ };
  }

  if (!kata && !context.explicit) return null;
  if (kata && kata.text.length < 1 && !context.explicit) return null;

  const opsi: Completion[] = [
    ...TEMPLATE.map((t) => snippetCompletion(t.isi, { label: t.label, detail: t.detail, type: 'text', boost: t.label === 'sout' || t.label === 'psvm' ? 3 : 2 })),
    ...KATA_KUNCI.map((k) => ({ label: k, type: 'keyword' })),
    ...TIPE_UMUM.map((t) => ({ label: t, type: 'class', boost: 1 })),
    ...[...kelas].filter((k) => !TIPE_UMUM.includes(k)).map((k) => ({ label: k, type: 'class', detail: 'class di kodemu', boost: 3 })),
    ...[...variabel.keys()].filter((v) => v !== kata?.text).map((v) => ({ label: v, type: 'variable', detail: variabel.get(v) || undefined, boost: 3 })),
    ...[...method].map((m) => snippetCompletion(`${m}(\${})`, { label: m, type: 'method', detail: 'method di kodemu', boost: 3 })),
  ];
  return { from: dariKata, options: opsi, validFor: /^\w*$/ };
}

// ───────────────────────── tanda salah huruf besar/kecil

export interface SalahHuruf {
  from: number;
  to: number;
  tertulis: string;
  benar: string;
}

const TIPE_TANDA = [...TIPE_UMUM, 'PrintStream'];
const KATA_KUNCI_TANDA = ['public', 'private', 'protected', 'static', 'void', 'int', 'char', 'class', 'return', 'if', 'else', 'for', 'while', 'new', 'final', 'import', 'package', 'extends', 'implements', 'interface', 'true', 'false', 'null', 'this', 'super', 'try', 'catch', 'throw', 'throws', 'break', 'continue', 'switch', 'case', 'boolean', 'double', 'long'];
const SEMUA_ANGGOTA = new Set(
  [...Object.values(METHOD_TIPE).flat(), ...Object.values(STATIS).flat(), ...OBJECT].map((d) => /^\w+/.exec(d)![0])
);

/**
 * Tulisan yang hanya beda huruf besar/kecil dari nama Java yang dikenal, misalnya string, system.out,
 * Arraylist, Public, .Length(). Nama yang memang dideklarasikan di kode (misalnya variabel list) tidak ditandai.
 */
export function cariSalahHuruf(kode: string): SalahHuruf[] {
  const bersih = kosongkanTeks(kode);
  const { kelas, variabel, method } = namaDeklarasi(kode);
  const dikenal = new Set<string>([...kelas, ...variabel.keys(), ...method]);
  const tipeKecil = new Map(TIPE_TANDA.map((t) => [t.toLowerCase(), t]));
  const kunciKecil = new Map(KATA_KUNCI_TANDA.map((k) => [k.toLowerCase(), k]));
  const anggotaKecil = new Map([...SEMUA_ANGGOTA].map((a) => [a.toLowerCase(), a]));
  const hasil: SalahHuruf[] = [];

  for (const m of bersih.matchAll(/[A-Za-z_]\w*/g)) {
    const kata = m[0];
    const from = m.index!;
    const to = from + kata.length;
    if (dikenal.has(kata)) continue;
    if (/^[A-Z][A-Z0-9_]+$/.test(kata)) continue; // konstanta, misalnya MAX atau STATUS_BARU
    const sebelum = bersih.slice(Math.max(0, from - 30), from);
    const sesudah = bersih.slice(to, to + 30);
    const setelahTitik = /\.\s*$/.test(sebelum);

    if (setelahTitik) {
      const benar = anggotaKecil.get(kata.toLowerCase());
      // Huruf besar setelah titik tanpa kurung biasanya nama class (import java.util.Set, Map.Entry), bukan salah tulis.
      const panggilan = /^\s*\(/.test(sesudah);
      if (benar && benar !== kata && (panggilan || /^[a-z]/.test(kata))) hasil.push({ from, to, tertulis: kata, benar });
      continue;
    }

    const tipe = KATA_KUNCI.includes(kata) ? undefined : tipeKecil.get(kata.toLowerCase());
    if (tipe && tipe !== kata) {
      // hanya di posisi tipe/class: deklarasi (string nama), akses statis (system.out), new arraylist<>(), generic
      if (/^\s*([A-Za-z_]|<|\[\s*\]|\.)/.test(sesudah) || /\bnew\s+$/.test(sebelum) || /[<,]\s*$/.test(sebelum)) {
        hasil.push({ from, to, tertulis: kata, benar: tipe });
      }
      continue;
    }

    const kunci = kunciKecil.get(kata.toLowerCase());
    if (kunci && kunci !== kata && kata !== 'Class' && !TIPE_UMUM.includes(kata)) hasil.push({ from, to, tertulis: kata, benar: kunci });
  }
  return hasil;
}

const lintHuruf = linter(
  (view) =>
    cariSalahHuruf(view.state.doc.toString()).map(
      (s): Diagnostic => ({
        from: s.from,
        to: s.to,
        severity: 'error',
        message: `Java membedakan huruf besar dan kecil. Maksudnya: ${s.benar}`,
        actions: [
          {
            name: `Ganti jadi ${s.benar}`,
            apply(v, from, to) {
              v.dispatch({ changes: { from, to, insert: s.benar } });
            },
          },
        ],
      })
    ),
  { delay: 400 }
);

/** Ekstensi CodeMirror untuk editor Java pintar. */
export function ekstensiJavaPintar(): Extension[] {
  return [
    javaLanguage.data.of({ autocomplete: saranJava }),
    // Tab menerima saran seperti IntelliJ; kalau tidak ada saran, Tab tetap untuk indentasi/isian template.
    Prec.highest(keymap.of([{ key: 'Tab', run: acceptCompletion }])),
    lintHuruf,
  ];
}
