export interface Topic {
  id: string;
  subject: string;
  title: string;
  body: string;
}

export interface DocInfo {
  name: string;
  size: number;
  pages: number;
  source: "pdf" | "sample";
}

export interface ToastItem {
  id: number;
  kind: "success" | "error" | "info";
  msg: string;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function countWords(s: string): number {
  return s.split(/\s+/).filter(Boolean).length;
}

export function padNum(n: number): string {
  return String(n).padStart(3, "0");
}

/** Kullanıcının verdiği örnek çıktı — birebir aynı format. */
export const SAMPLE_TOPICS: Topic[] = [
  {
    id: "turkce-topic-001",
    subject: "turkce",
    title: "SÖZCÜKTE ANLAM 1",
    body: "ÇOK ANLAMLILIK\n   Bir kelimenin birden çok anlam ifade etmesine sözcükte çok anlamlılık denilmektedir. Sözcükler cümle içinde kullanılırken\n   çok anlamlılık özelliği kazanır.\n   Sözcüklerin zaman içinde farklı nedenlerle değişik durumlar için kullanılması, bir sözcüğün birden fazla anlam taşımasına\n   neden olmuştur.\n\n   Almak:\n    1. İçine sığmak:\n        Bu bardak en fazla yarım litre su alır.\n\n    2. Kendine ulaştırılmak, iletilmek:\n        Sonunda güzel haberler aldık.\n\n    3. ... ile temizlemek:\n        Karyolanın altını süpürge ile al.\n\n    4. Yol gitmek, mesafe katetmek:\n        O yolu bir saatte alırsınız.\n\n   Bakmak:\n    1. Bir şeyin yüzü bir yöne doğru olmak:\n        Limana bakan balkondan deniz görünürdü.\n\n    2. Beslemek, geçindirmek:\n        Üç çocuklu bir aileye bakıyor.\n\n    3. Bir işi yapmak, bir işi yapmakla görevli olmak:\n        Pasaport işine polis bakar.\n\n    4. Başka bir şeyle ilgilenmeyip elindeki veya önündeki işle uğraşmak, olmak:\n        Çocuğum, sen derslerine bak.\n\n   Dönmek:\n    1. Kendini bir yandan bir yana çevirmek:\n        Yatağında sabaha kadar dönüp durdu.\n\n    2. Geri gelmek, geri gitmek:\n        Ertesi gün aynı yoldan Bodrum’a döndük.\n\n    3. Söz konusu etmek, hatırlamak:\n        Onun çocukluğuna, ilkokul yıllarına dönelim.\n\n    4. Hileyle, gizlice yapılmak:\n        Burada bir şeyler oluyor, bir şeyler dönüyor ama anlayamıyorum.\n\n    Çevirmek:\n     1. Bir şeyin yönünü değiştirmek:\n       Arkadaşım, başını çevirmeden cevap verdi.\n\n     2. Bir yerin çevresini bir şeyle sarmak, kuşatmak:\n       Yeni aldığı bağı çitle çevirdi.\n\n     3. Yolundan alıkoymak, yoldan döndürmek:\n       Arkadaşı bizi çevirip evine götürdü.\n\n     4. Yönetmek, idare etmek:\n       Eteği belinde, bütün evi o çeviriyor.",
  },
  {
    id: "turkce-topic-002",
    subject: "turkce",
    title: "CÜMLEDE ANLAM 1",
    body: "Cümlelerin anlamı, çeşitli ögelerin ve ilişkilerin bir araya gelmesiyle oluşur. Bu ögeler, cümlenin anlamını daha net hâle\n   getirir. İşte cümlede anlamı oluşturan bazı türler:\n\n   Öznel Cümle: Söyleyen kişinin kendi duygu veya düşüncelerini içeren cümlelerdir.\n    • Örnek: Mehmet çok güzel saz çalıyor.\n    • Örnek: Komşunun yaptığı kek çok güzeldi.\n\n   Nesnel Cümle: Nesnel cümle kişisel görüş ve duygulardan bağımsız, gözlemlerle doğrulanabilen, gerçekçi ifadeler içerir.\n   Anlamı objektiftir.\n    • Örnek: Bugün hava çok soğuk.\n    • Örnek: Yazar son romanında köy hayatını anlatmaktadır.\n\n   Atasözleri: Halk arasında yüzyıllar boyunca söylenmiş, genellikle öğüt verici, ders niteliğinde olan ve toplumun ortak\n   değer yargılarını yansıtan kısa ve özlü ifadelerdir. Genellikle gerçek bir olayı, durumu ya da davranış biçimini betimler.\n    • Örnek: Ne ekersen, onu biçersin.\n    • Örnek: Sakla samanı, gelir zamanı.\n\n   Deyimler: Bir dilde kelimelerin gerçek anlamlarının dışında kullanılarak belirli bir durumu ya da olayı ifade eden, anlamca\n   farklı, kalıplaşmış ifadelerdir. Genellikle eğretileme (mecaz) kullanılır ve sözcüklerin birleşimiyle yeni bir anlam ortaya\n   çıkar.\n    • Örnek: Ağzı kulaklarına varmak.\n    • Örnek: Bir taşla iki kuş vurmak.\n\n   Özdeyişler: Kısa ve özlü bir şekilde önemli bir düşünce ya da hayat dersini ifade eden anlamlı sözlerdir. Genellikle bir\n   filozof ya da bilge kişinin söylediği, zamanla halk arasında benimsenmiş sözlerdir. Özdeyişler, genellikle derin anlamlar\n   taşır ve insanlara hayatla ilgili önemli dersler verir.\n    • Örnek: \"Hayatta en hakiki mürşit ilimdir.\" (Mustafa Kemal Atatürk)\n    • Örnek: \"Bilgi, gücün anahtarıdır.\" (Francis Bacon)\n\n                DİKKAT\n\n        Sonuç olarak, cümlede anlam, cümlenin türüne ve kullanılan ögelere göre şekillenir. Cümledeki anlamı doğru\n        bir şekilde anlamak, dilin doğru kullanımını öğrenmek açısından önemlidir. Bu nedenle cümledeki sözcükleri\n        ve sözcükler arasındaki ilişkileri anlamak, iletişimi güçlendirir.",
  },
];

/** Boş durumda JSON panelinde gösterilen format önizlemesi. */
export const SCHEMA_PREVIEW = `[
  {
    "id": "turkce-topic-001",
    "subject": "turkce",
    "title": "SÖZCÜKTE ANLAM 1",
    "body": "ÇOK ANLAMLILIK\\n   Bir kelimenin birden çok
    anlam ifade etmesine...\\n\\n   Almak:\\n    1. İçine
    sığmak:\\n        Bu bardak en fazla yarım litre su alır."
  },
  {
    "id": "turkce-topic-002",
    "subject": "turkce",
    "title": "CÜMLEDE ANLAM 1",
    "body": "Cümlelerin anlamı, çeşitli ögelerin ve
    ilişkilerin bir araya gelmesiyle oluşur..."
  }
]`;
