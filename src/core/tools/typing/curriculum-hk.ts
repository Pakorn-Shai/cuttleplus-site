import type { ArcadeWordItem, CjkWord, TypingLesson } from "./types";

function w(
  hanzi: string,
  meaning: string,
  units: Array<[string, string, string]>,
): CjkWord {
  return {
    hanzi,
    meaning,
    units: units.map(([ch, roman, tone]) => ({
      hanzi: ch,
      roman,
      tone,
      displayRoman: `${roman}${tone}`,
    })),
  };
}

export const HK_LESSONS: TypingLesson[] = [
  // Chapter 1: Greetings & Daily Politeness
  {
    id: "hk-1-1",
    language: "hk",
    chapter: 1,
    chapterTitle: "บทที่ 1 · ทักทายสไตล์ฮ่องกง (日常問候)",
    order: 1,
    title: "คำทักทายพื้นฐาน 你好 · 早晨",
    subtitle: "เริ่มต้นด้วยคำทักทายที่ใช้ทุกวันในฮ่องกง",
    words: [
      w("你好", "สวัสดี", [["你", "nei", "5"], ["好", "hou", "2"]]),
      w("早晨", "อรุณสวัสดิ์", [["早", "zou", "2"], ["晨", "san", "4"]]),
      w("早唞", "ราตรีสวัสดิ์", [["早", "zou", "2"], ["唞", "tau", "2"]]),
      w("再見", "ลาก่อน", [["再", "zoi", "3"], ["見", "gin", "3"]]),
      w("拜拜", "บ๊ายบาย", [["拜", "baai", "1"], ["拜", "baai", "3"]]),
    ],
    targetWpm: { twoStar: 22, threeStar: 35 },
  },
  {
    id: "hk-1-2",
    language: "hk",
    chapter: 1,
    chapterTitle: "บทที่ 1 · ทักทายสไตล์ฮ่องกง (日常問候)",
    order: 2,
    title: "ขอบคุณและขอโทษ 唔該 · 多謝",
    subtitle: "คำสุภาพสำคัญมากในวัฒนธรรมกวางตุ้ง",
    words: [
      w("唔該", "ขอบคุณ/รบกวน", [["唔", "m", "4"], ["該", "goi", "1"]]),
      w("多謝", "ขอบคุณ (น้ำใจ/ของขวัญ)", [["多", "do", "1"], ["謝", "ze", "6"]]),
      w("對唔住", "ขอโทษ (จริงจัง)", [["對", "deoi", "3"], ["唔", "m", "4"], ["住", "zyu", "6"]]),
      w("唔緊要", "ไม่เป็นไร", [["唔", "m", "4"], ["緊", "gan", "2"], ["要", "jiu", "3"]]),
      w("冇問題", "ไม่มีปัญหา", [["冇", "mou", "5"], ["問", "man", "6"], ["題", "tai", "4"]]),
    ],
    targetWpm: { twoStar: 22, threeStar: 35 },
  },
  {
    id: "hk-1-3",
    language: "hk",
    chapter: 1,
    chapterTitle: "บทที่ 1 · ทักทายสไตล์ฮ่องกง (日常問候)",
    order: 3,
    title: "คำสั้นติดปากฮ่องกง 加油 · 好正",
    subtitle: "วลีสั้น ๆ ที่ได้ยินตลอดในชีวิตประจำวัน",
    words: [
      w("加油", "สู้ ๆ", [["加", "gaa", "1"], ["油", "jau", "2"]]),
      w("好正", "เจ๋งมาก/เยี่ยมมาก", [["好", "hou", "2"], ["正", "zeng", "3"]]),
      w("好開心", "ดีใจมาก", [["好", "hou", "2"], ["開", "hoi", "1"], ["心", "sam", "1"]]),
      w("慢慢行", "เดินดี ๆ นะ", [["慢", "maan", "6"], ["慢", "maan", "6"], ["行", "haang", "4"]]),
      w("食飯未", "กินข้าวหรือยัง", [["食", "sik", "6"], ["飯", "faan", "6"], ["未", "mei", "6"]]),
    ],
    targetWpm: { twoStar: 24, threeStar: 38 },
  },

  // Chapter 2: Dim Sum & Cha Chaan Teng
  {
    id: "hk-2-1",
    language: "hk",
    chapter: 2,
    chapterTitle: "บทที่ 2 · ติ่มซำ & ฉ่าชานเท้ง (飲茶與茶餐廳)",
    order: 4,
    title: "เมนูติ่มซำยอดฮิต 飲茶 · 蝦餃",
    subtitle: "ฝึกพิมพ์ชื่อติ่มซำที่สั่งจริงเวลาไปฮ่องกง",
    words: [
      w("飲茶", "กินติ่มซำ/ดื่มชา", [["飲", "jam", "2"], ["茶", "caa", "4"]]),
      w("點心", "ติ่มซำ", [["點", "dim", "2"], ["心", "sam", "1"]]),
      w("蝦餃", "ฮะเก๋า", [["蝦", "haa", "1"], ["餃", "gaau", "2"]]),
      w("燒賣", "ขนมจีบ", [["燒", "siu", "1"], ["賣", "maai", "2"]]),
      w("叉燒包", "ซาลาเปาหมูแดง", [["叉", "caa", "1"], ["燒", "siu", "1"], ["包", "baau", "1"]]),
    ],
    targetWpm: { twoStar: 24, threeStar: 38 },
  },
  {
    id: "hk-2-2",
    language: "hk",
    chapter: 2,
    chapterTitle: "บทที่ 2 · ติ่มซำ & ฉ่าชานเท้ง (飲茶與茶餐廳)",
    order: 5,
    title: "คาเฟ่ฮ่องกง 凍檸茶 · 菠蘿包",
    subtitle: "เครื่องดื่มและของอร่อยประจำร้าน茶餐廳",
    words: [
      w("奶茶", "ชานมฮ่องกง", [["奶", "naai", "5"], ["茶", "caa", "4"]]),
      w("凍檸茶", "ชามะนาวเย็น", [["凍", "dung", "3"], ["檸", "ning", "4"], ["茶", "caa", "4"]]),
      w("菠蘿包", "ขนมปังสับปะรด", [["菠", "bo", "1"], ["蘿", "lo", "4"], ["包", "baau", "1"]]),
      w("蛋撻", "ทาร์ตไข่", [["蛋", "daan", "6"], ["撻", "taat", "1"]]),
      w("鴛鴦", "ชาผสมกาแฟ", [["鴛", "jyun", "1"], ["鴦", "joeng", "1"]]),
    ],
    targetWpm: { twoStar: 24, threeStar: 38 },
  },
  {
    id: "hk-2-3",
    language: "hk",
    chapter: 2,
    chapterTitle: "บทที่ 2 · ติ่มซำ & ฉ่าชานเท้ง (飲茶與茶餐廳)",
    order: 6,
    title: "สั่งอาหารและเช็กบิล 埋單 · 好味",
    subtitle: "คำศัพท์เวลาสั่งอาหารในร้าน",
    words: [
      w("好味", "อร่อย", [["好", "hou", "2"], ["味", "mei", "6"]]),
      w("走甜", "ไม่หวาน", [["走", "zau", "2"], ["甜", "tim", "4"]]),
      w("少冰", "น้ำแข็งน้อย", [["少", "siu", "2"], ["冰", "bing", "1"]]),
      w("外賣", "สั่งกลับบ้าน", [["外", "ngoi", "6"], ["賣", "maai", "6"]]),
      w("埋單", "เช็กบิล", [["埋", "maai", "4"], ["單", "daan", "1"]]),
    ],
    targetWpm: { twoStar: 25, threeStar: 40 },
  },

  // Chapter 3: Places & Travel in Hong Kong
  {
    id: "hk-3-1",
    language: "hk",
    chapter: 3,
    chapterTitle: "บทที่ 3 · เที่ยวฮ่องกงและการเดินทาง (香港遊記)",
    order: 7,
    title: "ย่านดังในฮ่องกง 中環 · 旺角",
    subtitle: "ชื่อย่านและเกาะหลักของฮ่องกง",
    words: [
      w("香港", "ฮ่องกง", [["香", "hoeng", "1"], ["港", "gong", "2"]]),
      w("九龍", "เกาลูน", [["九", "gau", "2"], ["龍", "lung", "4"]]),
      w("中環", "เซ็นทรัล", [["中", "zung", "1"], ["環", "waan", "4"]]),
      w("旺角", "มงก๊ก", [["旺", "wong", "6"], ["角", "gok", "3"]]),
      w("尖沙咀", "จิมซาจุ่ย", [["尖", "zim", "1"], ["沙", "saa", "1"], ["咀", "zeoi", "2"]]),
    ],
    targetWpm: { twoStar: 25, threeStar: 40 },
  },
  {
    id: "hk-3-2",
    language: "hk",
    chapter: 3,
    chapterTitle: "บทที่ 3 · เที่ยวฮ่องกงและการเดินทาง (香港遊記)",
    order: 8,
    title: "การเดินทาง 地鐵 · 巴士 · 機場",
    subtitle: "คำศัพท์การเดินทางรอบเมือง",
    words: [
      w("地鐵", "รถไฟฟ้า MTR", [["地", "dei", "6"], ["鐵", "tit", "3"]]),
      w("巴士", "รถบัส", [["巴", "baa", "1"], ["士", "si", "2"]]),
      w("的士", "แท็กซี่", [["的", "dik", "1"], ["士", "si", "2"]]),
      w("機場", "สนามบิน", [["機", "gei", "1"], ["場", "coeng", "4"]]),
      w("酒店", "โรงแรม", [["酒", "zau", "2"], ["店", "dim", "3"]]),
    ],
    targetWpm: { twoStar: 26, threeStar: 42 },
  },
  {
    id: "hk-3-3",
    language: "hk",
    chapter: 3,
    chapterTitle: "บทที่ 3 · เที่ยวฮ่องกงและการเดินทาง (香港遊記)",
    order: 9,
    title: "ถามทางและช้อปปิ้ง 幾多錢 · 去邊度",
    subtitle: "ประโยคสั้น ๆ ที่ใช้ถามทางและซื้อของ",
    words: [
      w("幾多錢", "ราคาเท่าไหร่", [["幾", "gei", "2"], ["多", "do", "1"], ["錢", "cin", "2"]]),
      w("去邊度", "ไปที่ไหน", [["去", "heoi", "3"], ["邊", "bin", "1"], ["度", "dou", "6"]]),
      w("八達通", "บัตร Octopus", [["八", "baat", "3"], ["達", "daat", "6"], ["通", "tung", "1"]]),
      w("出口", "ทางออก", [["出", "ceot", "1"], ["口", "hau", "2"]]),
      w("地圖", "แผนที่", [["地", "dei", "6"], ["圖", "tou", "4"]]),
    ],
    targetWpm: { twoStar: 26, threeStar: 42 },
  },

  // Chapter 4: Real Cantonese Sentences
  {
    id: "hk-4-1",
    language: "hk",
    chapter: 4,
    chapterTitle: "บทที่ 4 · ประโยคกวางตุ้งแท้ (粵語會話)",
    order: 10,
    title: "สนทนาสบาย ๆ 我鍾意香港",
    subtitle: "รวมคำเป็นประโยคสั้นที่พูดจริง",
    words: [
      w("我鍾意", "ฉันชอบ", [["我", "ngo", "5"], ["鍾", "zung", "1"], ["意", "ji", "3"]]),
      w("香港", "ฮ่องกง", [["香", "hoeng", "1"], ["港", "gong", "2"]]),
      w("今日", "วันนี้", [["今", "gam", "1"], ["日", "jat", "6"]]),
      w("天氣", "อากาศ", [["天", "tin", "1"], ["氣", "hei", "3"]]),
      w("好好", "ดีมาก", [["好", "hou", "2"], ["好", "hou", "2"]]),
    ],
    targetWpm: { twoStar: 28, threeStar: 44 },
  },
  {
    id: "hk-4-2",
    language: "hk",
    chapter: 4,
    chapterTitle: "บทที่ 4 · ประโยคกวางตุ้งแท้ (粵語會話)",
    order: 11,
    title: "ชวนเพื่อนไปกินติ่มซำ",
    subtitle: "ฝึกพิมพ์ประโยคต่อเนื่องให้คล่องนิ้ว",
    words: [
      w("一齊", "ด้วยกัน", [["一", "jat", "1"], ["齊", "cai", "4"]]),
      w("去", "ไป", [["去", "heoi", "3"]]),
      w("飲茶", "กินติ่มซำ", [["飲", "jam", "2"], ["茶", "caa", "4"]]),
      w("好唔好", "ดีไหม", [["好", "hou", "2"], ["唔", "m", "4"], ["好", "hou", "2"]]),
      w("唔好意思", "เกรงใจ/ขอโทษนะ", [["唔", "m", "4"], ["好", "hou", "2"], ["意", "ji", "3"], ["思", "si", "1"]]),
    ],
    targetWpm: { twoStar: 28, threeStar: 44 },
  },
  {
    id: "hk-4-3",
    language: "hk",
    chapter: 4,
    chapterTitle: "บทที่ 4 · ประโยคกวางตุ้งแท้ (粵語會話)",
    order: 12,
    title: "บททดสอบกวางตุ้ง (ลองเปิดโหมดเลขวรรณยุกต์ 1–6!)",
    subtitle: "ทบทวนคำเด็ดฮ่องกงครบทุกระดับเสียง",
    words: [
      w("早晨", "อรุณสวัสดิ์", [["早", "zou", "2"], ["晨", "san", "4"]]),
      w("唔該", "ขอบคุณ/รบกวน", [["唔", "m", "4"], ["該", "goi", "1"]]),
      w("凍檸茶", "ชามะนาวเย็น", [["凍", "dung", "3"], ["檸", "ning", "4"], ["茶", "caa", "4"]]),
      w("尖沙咀", "จิมซาจุ่ย", [["尖", "zim", "1"], ["沙", "saa", "1"], ["咀", "zeoi", "2"]]),
      w("加油", "สู้ ๆ", [["加", "gaa", "1"], ["油", "jau", "2"]]),
      w("好正", "เจ๋งมาก", [["好", "hou", "2"], ["正", "zeng", "3"]]),
    ],
    targetWpm: { twoStar: 30, threeStar: 46 },
  },
];

export const HK_ARCADE_WORDS: ArcadeWordItem[] = HK_LESSONS.flatMap((lesson) =>
  (lesson.words ?? []).map((word) => ({
    display: word.hanzi,
    input: word.units.map((u) => u.roman).join(""),
    altInputs: [word.units.map((u) => `${u.roman}${u.tone ?? ""}`).join("")],
    imeInput: word.hanzi,
    ruby: word.units.map((u) => u.displayRoman).join(" "),
    meaning: word.meaning,
  })),
);

export const HK_FREE_WORDS: Array<{ id: string; label: string; words: CjkWord[] }> = [
  {
    id: "hk-free-1",
    label: "รวมศัพท์ฮ่องกง — อาหาร & เที่ยว",
    words: [
      ...(HK_LESSONS[3].words ?? []),
      ...(HK_LESSONS[4].words ?? []),
      ...(HK_LESSONS[6].words ?? []),
    ],
  },
  {
    id: "hk-free-2",
    label: "รวมศัพท์ฮ่องกง — สนทนาประจำวัน",
    words: [
      ...(HK_LESSONS[0].words ?? []),
      ...(HK_LESSONS[1].words ?? []),
      ...(HK_LESSONS[2].words ?? []),
    ],
  },
];
