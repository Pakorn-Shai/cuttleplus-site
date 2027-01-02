import type { ArcadeWordItem, CjkWord, TypingLesson } from "./types";

function w(
  hanzi: string,
  meaning: string,
  units: Array<[string, string, string, string, string[]?]>,
): CjkWord {
  return {
    hanzi,
    meaning,
    units: units.map(([ch, roman, tone, displayRoman, altRomans]) => ({
      hanzi: ch,
      roman,
      tone,
      displayRoman,
      altRomans,
    })),
  };
}

export const CN_LESSONS: TypingLesson[] = [
  // Chapter 1: Pinyin Basics & HSK 1 Greetings
  {
    id: "cn-1-1",
    language: "cn",
    chapter: 1,
    chapterTitle: "บทที่ 1 · พื้นฐาน Pinyin & คำทักทาย (基础问候)",
    order: 1,
    title: "ทักทายและขอบคุณ 你好 · 谢谢",
    subtitle: "เริ่มต้นพิมพ์พินอินด้วยคำทักทาย HSK 1",
    words: [
      w("你好", "สวัสดี", [["你", "ni", "3", "nǐ"], ["好", "hao", "3", "hǎo"]]),
      w("谢谢", "ขอบคุณ", [["谢", "xie", "4", "xiè"], ["谢", "xie", "5", "xie"]]),
      w("再见", "ลาก่อน", [["再", "zai", "4", "zài"], ["见", "jian", "4", "jiàn"]]),
      w("不客气", "ไม่เป็นไร", [["不", "bu", "2", "bú"], ["客", "ke", "4", "kè"], ["气", "qi", "5", "qi"]]),
      w("没关系", "ไม่เป็นไรนะ", [["没", "mei", "2", "méi"], ["关", "guan", "1", "guān"], ["系", "xi", "5", "xi"]]),
    ],
    targetWpm: { twoStar: 24, threeStar: 38 },
  },
  {
    id: "cn-1-2",
    language: "cn",
    chapter: 1,
    chapterTitle: "บทที่ 1 · พื้นฐาน Pinyin & คำทักทาย (基础问候)",
    order: 2,
    title: "ผู้คนและการเรียนรู้ 朋友 · 学习",
    subtitle: "คำนามและกริยาพื้นฐานที่ใช้บ่อยมาก",
    words: [
      w("中国", "ประเทศจีน", [["中", "zhong", "1", "zhōng"], ["国", "guo", "2", "guó"]]),
      w("泰国", "ประเทศไทย", [["泰", "tai", "4", "tài"], ["国", "guo", "2", "guó"]]),
      w("朋友", "เพื่อน", [["朋", "peng", "2", "péng"], ["友", "you", "5", "you"]]),
      w("学习", "เรียนรู้", [["学", "xue", "2", "xué"], ["习", "xi", "2", "xí"]]),
      w("工作", "ทำงาน", [["工", "gong", "1", "gōng"], ["作", "zuo", "4", "zuò"]]),
    ],
    targetWpm: { twoStar: 24, threeStar: 38 },
  },
  {
    id: "cn-1-3",
    language: "cn",
    chapter: 1,
    chapterTitle: "บทที่ 1 · พื้นฐาน Pinyin & คำทักทาย (基础问候)",
    order: 3,
    title: "พยัญชนะพิเศษและสระ ü (พิมพ์ v แทน ü)",
    subtitle: "ฝึกคำที่มีเสียง ü เช่น 旅游 (lvyou) และ 绿色 (lvse)",
    words: [
      w("旅游", "ท่องเที่ยว", [["旅", "lv", "3", "lǚ", ["lu"]], ["游", "you", "2", "yóu"]]),
      w("绿色", "สีเขียว", [["绿", "lv", "4", "lǜ", ["lu"]], ["色", "se", "4", "sè"]]),
      w("女儿", "ลูกสาว", [["女", "nv", "3", "nǚ", ["nu"]], ["儿", "er", "2", "ér"]]),
      w("知道", "รู้/ทราบ", [["知", "zhi", "1", "zhī"], ["道", "dao", "5", "dao"]]),
      w("准备", "เตรียมตัว", [["准", "zhun", "3", "zhǔn"], ["备", "bei", "4", "bèi"]]),
    ],
    targetWpm: { twoStar: 24, threeStar: 38 },
  },

  // Chapter 2: Time & Everyday Life
  {
    id: "cn-2-1",
    language: "cn",
    chapter: 2,
    chapterTitle: "บทที่ 2 · เวลาและชีวิตประจำวัน (日常生活)",
    order: 4,
    title: "วันเวลา 今天 · 明天 · 现在",
    subtitle: "คำบอกเวลาที่ใช้บ่อยในบทสนทนา",
    words: [
      w("今天", "วันนี้", [["今", "jin", "1", "jīn"], ["天", "tian", "1", "tiān"]]),
      w("明天", "พรุ่งนี้", [["明", "ming", "2", "míng"], ["天", "tian", "1", "tiān"]]),
      w("昨天", "เมื่อวาน", [["昨", "zuo", "2", "zuó"], ["天", "tian", "1", "tiān"]]),
      w("现在", "ตอนนี้", [["现", "xian", "4", "xiàn"], ["在", "zai", "4", "zài"]]),
      w("时间", "เวลา", [["时", "shi", "2", "shí"], ["间", "jian", "1", "jiān"]]),
    ],
    targetWpm: { twoStar: 26, threeStar: 40 },
  },
  {
    id: "cn-2-2",
    language: "cn",
    chapter: 2,
    chapterTitle: "บทที่ 2 · เวลาและชีวิตประจำวัน (日常生活)",
    order: 5,
    title: "ของใช้และเครื่องดื่ม 咖啡 · 电脑",
    subtitle: "ศัพท์รอบตัวในโต๊ะทำงานและคาเฟ่",
    words: [
      w("咖啡", "กาแฟ", [["咖", "ka", "1", "kā"], ["啡", "fei", "1", "fēi"]]),
      w("奶茶", "ชานม", [["奶", "nai", "3", "nǎi"], ["茶", "cha", "2", "chá"]]),
      w("电脑", "คอมพิวเตอร์", [["电", "dian", "4", "diàn"], ["脑", "nao", "3", "nǎo"]]),
      w("手机", "มือถือ", [["手", "shou", "3", "shǒu"], ["机", "ji", "1", "jī"]]),
      w("键盘", "คีย์บอร์ด", [["键", "jian", "4", "jiàn"], ["盘", "pan", "2", "pán"]]),
    ],
    targetWpm: { twoStar: 26, threeStar: 40 },
  },
  {
    id: "cn-2-3",
    language: "cn",
    chapter: 2,
    chapterTitle: "บทที่ 2 · เวลาและชีวิตประจำวัน (日常生活)",
    order: 6,
    title: "ความรู้สึกและการกระทำ 喜欢 · 练习",
    subtitle: "คำกริยาบอกความชอบและการฝึกฝน",
    words: [
      w("喜欢", "ชอบ", [["喜", "xi", "3", "xǐ"], ["欢", "huan", "5", "huan"]]),
      w("开心", "มีความสุข", [["开", "kai", "1", "kāi"], ["心", "xin", "1", "xīn"]]),
      w("打字", "พิมพ์ดีด", [["打", "da", "3", "dǎ"], ["字", "zi", "4", "zì"]]),
      w("练习", "ฝึกซ้อม", [["练", "lian", "4", "liàn"], ["习", "xi", "2", "xí"]]),
      w("进步", "ก้าวหน้า", [["进", "jin", "4", "jìn"], ["步", "bu", "4", "bù"]]),
    ],
    targetWpm: { twoStar: 28, threeStar: 42 },
  },

  // Chapter 3: Work & Technology
  {
    id: "cn-3-1",
    language: "cn",
    chapter: 3,
    chapterTitle: "บทที่ 3 · การทำงานและเทคโนโลยี (职场与科技)",
    order: 7,
    title: "คำศัพท์เทคโนโลยี 人工智能 · 数据",
    subtitle: "คำศัพท์ยุคดิจิทัลและซอฟต์แวร์",
    words: [
      w("数据", "ข้อมูล", [["数", "shu", "4", "shù"], ["据", "ju", "4", "jù"]]),
      w("设计", "ออกแบบ", [["设", "she", "4", "shè"], ["计", "ji", "4", "jì"]]),
      w("程序", "โปรแกรม", [["程", "cheng", "2", "chéng"], ["序", "xu", "4", "xù"]]),
      w("工具", "เครื่องมือ", [["工", "gong", "1", "gōng"], ["具", "ju", "4", "jù"]]),
      w("人工智能", "ปัญญาประดิษฐ์", [["人", "ren", "2", "rén"], ["工", "gong", "1", "gōng"], ["智", "zhi", "4", "zhì"], ["能", "neng", "2", "néng"]]),
    ],
    targetWpm: { twoStar: 28, threeStar: 44 },
  },
  {
    id: "cn-3-2",
    language: "cn",
    chapter: 3,
    chapterTitle: "บทที่ 3 · การทำงานและเทคโนโลยี (职场与科技)",
    order: 8,
    title: "การจดบันทึกและเป้าหมาย 知识 · 目标",
    subtitle: "คำศัพท์เกี่ยวกับการพัฒนาตัวเอง",
    words: [
      w("知识", "ความรู้", [["知", "zhi", "1", "zhī"], ["识", "shi", "5", "shi"]]),
      w("笔记", "บันทึก/โน้ต", [["笔", "bi", "3", "bǐ"], ["记", "ji", "4", "jì"]]),
      w("目标", "เป้าหมาย", [["目", "mu", "4", "mù"], ["标", "biao", "1", "biāo"]]),
      w("效率", "ประสิทธิภาพ", [["效", "xiao", "4", "xiào"], ["率", "lv", "4", "lǜ", ["lu"]]]),
      w("习惯", "นิสัย/ความเคยชิน", [["习", "xi", "2", "xí"], ["惯", "guan", "4", "guàn"]]),
    ],
    targetWpm: { twoStar: 28, threeStar: 44 },
  },
  {
    id: "cn-3-3",
    language: "cn",
    chapter: 3,
    chapterTitle: "บทที่ 3 · การทำงานและเทคโนโลยี (职场与科技)",
    order: 9,
    title: "ประโยคสั้นสร้างแรงบันดาลใจ",
    subtitle: "เรียงคำเป็นประโยคจริงเพื่อความคล่องตัว",
    words: [
      w("每天", "ทุกวัน", [["每", "mei", "3", "měi"], ["天", "tian", "1", "tiān"]]),
      w("练习", "ฝึกซ้อม", [["练", "lian", "4", "liàn"], ["习", "xi", "2", "xí"]]),
      w("十分钟", "สิบนาที", [["十", "shi", "2", "shí"], ["分", "fen", "1", "fēn"], ["钟", "zhong", "1", "zhōng"]]),
      w("速度", "ความเร็ว", [["速", "su", "4", "sù"], ["度", "du", "4", "dù"]]),
      w("越来越快", "เร็วขึ้นเรื่อย ๆ", [["越", "yue", "4", "yuè"], ["来", "lai", "2", "lái"], ["越", "yue", "4", "yuè"], ["快", "kuai", "4", "kuài"]]),
    ],
    targetWpm: { twoStar: 30, threeStar: 46 },
  },

  // Chapter 4: Idioms & Fluency
  {
    id: "cn-4-1",
    language: "cn",
    chapter: 4,
    chapterTitle: "บทที่ 4 · สำนวนจีน & ความคล่องแคล่ว (成语与进阶)",
    order: 10,
    title: "สำนวนจีน 4 คำ (成语) ชุดที่ 1",
    subtitle: "ฝึกพิมพ์สำนวนคลาสสิกที่จำง่ายและใช้บ่อย",
    words: [
      w("一心一意", "ตั้งใจแน่วแน่", [["一", "yi", "1", "yī"], ["心", "xin", "1", "xīn"], ["一", "yi", "1", "yī"], ["意", "yi", "4", "yì"]]),
      w("坚持不懈", "พากเพียรไม่ย่อท้อ", [["坚", "jian", "1", "jiān"], ["持", "chi", "2", "chí"], ["不", "bu", "2", "bú"], ["懈", "xie", "4", "xiè"]]),
      w("水落石出", "ความจริงปรากฏ", [["水", "shui", "3", "shuǐ"], ["落", "luo", "4", "luò"], ["石", "shi", "2", "shí"], ["出", "chu", "1", "chū"]]),
    ],
    targetWpm: { twoStar: 30, threeStar: 46 },
  },
  {
    id: "cn-4-2",
    language: "cn",
    chapter: 4,
    chapterTitle: "บทที่ 4 · สำนวนจีน & ความคล่องแคล่ว (成语与进阶)",
    order: 11,
    title: "สำนวนจีน 4 คำ (成语) ชุดที่ 2",
    subtitle: "สำนวนเกี่ยวกับการเรียนรู้และความสำเร็จ",
    words: [
      w("循序渐进", "ค่อยเป็นค่อยไปตามลำดับ", [["循", "xun", "2", "xún"], ["序", "xu", "4", "xù"], ["渐", "jian", "4", "jiàn"], ["进", "jin", "4", "jìn"]]),
      w("得心应手", "คล่องแคล่วดังใจนึก", [["得", "de", "2", "dé"], ["心", "xin", "1", "xīn"], ["应", "ying", "4", "yìng"], ["手", "shou", "3", "shǒu"]]),
      w("半途而废", "ล้มเลิกกลางคัน", [["半", "ban", "4", "bàn"], ["途", "tu", "2", "tú"], ["而", "er", "2", "ér"], ["废", "fei", "4", "fèi"]]),
    ],
    targetWpm: { twoStar: 32, threeStar: 48 },
  },
  {
    id: "cn-4-3",
    language: "cn",
    chapter: 4,
    chapterTitle: "บทที่ 4 · สำนวนจีน & ความคล่องแคล่ว (成语与进阶)",
    order: 12,
    title: "บททดสอบความคล่องภาษาจีนกลาง",
    subtitle: "รวมประโยคและศัพท์ครบชุดสำหรับท้าทาย 3 ดาว",
    words: [
      w("学习", "เรียนรู้", [["学", "xue", "2", "xué"], ["习", "xi", "2", "xí"]]),
      w("打字", "พิมพ์ดีด", [["打", "da", "3", "dǎ"], ["字", "zi", "4", "zì"]]),
      w("需要", "จำเป็นต้อง", [["需", "xu", "1", "xū"], ["要", "yao", "4", "yào"]]),
      w("耐心", "ความอดทน", [["耐", "nai", "4", "nài"], ["心", "xin", "1", "xīn"]]),
      w("只要", "ขอเพียงแค่", [["只", "zhi", "3", "zhǐ"], ["要", "yao", "4", "yào"]]),
      w("坚持", "ยืนหยัด", [["坚", "jian", "1", "jiān"], ["持", "chi", "2", "chí"]]),
      w("一定", "จะต้อง...แน่นอน", [["一", "yi", "2", "yí"], ["定", "ding", "4", "dìng"]]),
      w("成功", "สำเร็จ", [["成", "cheng", "2", "chéng"], ["功", "gong", "1", "gōng"]]),
    ],
    targetWpm: { twoStar: 34, threeStar: 50 },
  },
];

export const CN_ARCADE_WORDS: ArcadeWordItem[] = CN_LESSONS.flatMap((lesson) =>
  (lesson.words ?? []).map((word) => ({
    display: word.hanzi,
    input: word.units.map((u) => u.roman).join(""),
    altInputs: [
      word.units.map((u) => (u.altRomans?.[0] ?? u.roman)).join(""),
    ],
    imeInput: word.hanzi,
    ruby: word.units.map((u) => u.displayRoman).join(" "),
    meaning: word.meaning,
  })),
);

export const CN_FREE_WORDS: Array<{ id: string; label: string; words: CjkWord[] }> = [
  {
    id: "cn-free-1",
    label: "รวมศัพท์จีนกลาง — ชีวิตประจำวัน & เทคโนโลยี",
    words: [
      ...(CN_LESSONS[4].words ?? []),
      ...(CN_LESSONS[6].words ?? []),
      ...(CN_LESSONS[7].words ?? []),
    ],
  },
  {
    id: "cn-free-2",
    label: "รวมสำนวนจีน 4 คำ (成语)",
    words: [
      ...(CN_LESSONS[9].words ?? []),
      ...(CN_LESSONS[10].words ?? []),
    ],
  },
];
