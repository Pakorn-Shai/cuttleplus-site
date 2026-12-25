export type QuizCategory = "sql" | "python" | "web" | "math";
export type QuizLevel = "easy" | "medium" | "hard";

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  level: QuizLevel;
  prompt: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  category: QuizCategory;
  level: QuizLevel;
  score: number;
  elapsedSec: number;
  won: boolean;
  createdAt: string;
}

export const QUIZ_RULES = {
  roundDurationSec: 60,
  targetScore: 10,
} as const;

export const QUIZ_CATEGORIES: { id: QuizCategory; label: string }[] = [
  { id: "sql", label: "SQL & Database" },
  { id: "python", label: "Python & Programming" },
  { id: "web", label: "HTML / CSS / JS" },
  { id: "math", label: "คณิตศาสตร์ (Math)" },
];

export const QUIZ_LEVELS: { id: QuizLevel; label: string }[] = [
  { id: "easy", label: "ง่าย (Easy)" },
  { id: "medium", label: "กลาง (Medium)" },
  { id: "hard", label: "ยาก (Hard)" },
];

export const QUESTION_BANK: QuizQuestion[] = [
  // SQL
  { id: "sql-1", category: "sql", level: "easy", prompt: "คำสั่ง SQL ใดใช้ดึงข้อมูลจากตาราง?", choices: ["SELECT", "INSERT", "UPDATE", "DROP"], correctIndex: 0, explanation: "SELECT ใช้สำหรับ query ดึงแถวข้อมูลจากตาราง" },
  { id: "sql-2", category: "sql", level: "easy", prompt: "Clause ใดใช้กรองแถวก่อนการ GROUP BY?", choices: ["HAVING", "WHERE", "ORDER BY", "LIMIT"], correctIndex: 1, explanation: "WHERE กรองแถวข้อมูลก่อนจัดกลุ่ม ส่วน HAVING กรองหลัง GROUP BY" },
  { id: "sql-3", category: "sql", level: "easy", prompt: "คำสั่งใดใช้เรียงลำดับผลลัพธ์จากมากไปน้อย?", choices: ["SORT DESC", "ORDER BY col DESC", "GROUP BY DESC", "RANK DESC"], correctIndex: 1, explanation: "ORDER BY <column> DESC เรียงจากมากไปน้อย" },
  { id: "sql-4", category: "sql", level: "easy", prompt: "ฟังก์ชันใดนับจำนวนแถวใน SQL?", choices: ["SUM()", "COUNT()", "TOTAL()", "LEN()"], correctIndex: 1, explanation: "COUNT(*) หรือ COUNT(column) ใช้นับจำนวนแถว" },
  { id: "sql-5", category: "sql", level: "easy", prompt: "คำสั่งใดใช้ตัดค่าซ้ำในผลลัพธ์ SELECT?", choices: ["UNIQUE", "DISTINCT", "SINGLE", "DEDUP"], correctIndex: 1, explanation: "SELECT DISTINCT คืนเฉพาะค่าที่ไม่ซ้ำกัน" },
  { id: "sql-6", category: "sql", level: "medium", prompt: "JOIN แบบใดคืนทุกแถวจากตารางซ้ายแม้ไม่มีคู่ในตารางขวา?", choices: ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "CROSS JOIN"], correctIndex: 1, explanation: "LEFT JOIN เก็บทุกแถวของตารางซ้ายและเติม NULL เมื่อไม่พบคู่ฝั่งขวา" },
  { id: "sql-7", category: "sql", level: "medium", prompt: "CTE ใน SQL Server / PostgreSQL ขึ้นต้นด้วยคำสั่งใด?", choices: ["DEFINE", "WITH", "TEMP", "DECLARE"], correctIndex: 1, explanation: "Common Table Expression (CTE) ประกาศด้วย WITH cte_name AS (...)" },
  { id: "sql-8", category: "sql", level: "medium", prompt: "ความต่างระหว่าง UNION กับ UNION ALL คืออะไร?", choices: ["UNION ALL ลบแถวซ้ำ", "UNION ลบแถวซ้ำ ส่วน UNION ALL เก็บทั้งหมด", "UNION เร็วกว่าเสมอ", "ใช้แทน JOIN ได้"], correctIndex: 1, explanation: "UNION จะ deduplicate แถวซ้ำ ส่วน UNION ALL รวมทุกแถวตรงๆ และเร็วกว่า" },
  { id: "sql-9", category: "sql", level: "hard", prompt: "Window Function ใดให้ลำดับต่อเนื่อง 1, 2, 2, 3 โดยไม่ข้ามเลขเมื่อค่าเท่ากัน?", choices: ["ROW_NUMBER()", "RANK()", "DENSE_RANK()", "NTILE()"], correctIndex: 2, explanation: "DENSE_RANK() ไม่ข้ามลำดับเมื่อมีค่าซ้ำ ต่างจาก RANK() ที่จะเป็น 1, 2, 2, 4" },
  { id: "sql-10", category: "sql", level: "medium", prompt: "ใน SQL ค่า NULL เปรียบเทียบด้วยเครื่องหมายใดจึงจะถูกต้อง?", choices: ["= NULL", "IS NULL", "== NULL", "EQUALS NULL"], correctIndex: 1, explanation: "ต้องใช้ IS NULL หรือ IS NOT NULL เพราะ NULL = NULL ให้ผลเป็น UNKNOWN" },
  { id: "sql-11", category: "sql", level: "easy", prompt: "คำสั่ง DDL ใดใช้สร้างตารางใหม่?", choices: ["MAKE TABLE", "CREATE TABLE", "NEW TABLE", "ADD TABLE"], correctIndex: 1, explanation: "CREATE TABLE เป็นคำสั่ง DDL สำหรับสร้างตารางใหม่" },
  { id: "sql-12", category: "sql", level: "hard", prompt: "ใน SQL Server คำสั่งใดใช้จำกัดผลลัพธ์ 10 แถวแรกแบบมาตรฐาน T-SQL?", choices: ["SELECT TOP 10 ...", "SELECT FIRST 10 ...", "SELECT HEAD 10 ...", "SELECT LIMIT 10 ..."], correctIndex: 0, explanation: "MS SQL Server ใช้ SELECT TOP 10 หรือ OFFSET ... FETCH NEXT" },

  // Python
  { id: "py-1", category: "python", level: "easy", prompt: "ชนิดข้อมูลใดใน Python ที่เปลี่ยนแปลงค่าไม่ได้ (Immutable)?", choices: ["list", "dict", "tuple", "set"], correctIndex: 2, explanation: "tuple เป็น immutable ส่วน list, dict, set แก้ไขสมาชิกได้" },
  { id: "py-2", category: "python", level: "easy", prompt: "ผลลัพธ์ของ len([10, 20, 30]) คือข้อใด?", choices: ["2", "3", "30", "Error"], correctIndex: 1, explanation: "list มีสมาชิก 3 ตัว len() จึงคืนค่า 3" },
  { id: "py-3", category: "python", level: "easy", prompt: "คำสั่งใดใช้นิยามฟังก์ชันใน Python?", choices: ["function", "def", "fn", "func"], correctIndex: 1, explanation: "Python ใช้คีย์เวิร์ด def ตามด้วยชื่อฟังก์ชัน" },
  { id: "py-4", category: "python", level: "easy", prompt: "ไลบรารีใดนิยมใช้จัดการตาราง DataFrame ใน Python?", choices: ["pandas", "flask", "tkinter", "re"], correctIndex: 0, explanation: "pandas เป็นไลบรารีหลักสำหรับจัดการข้อมูลแบบตาราง (DataFrame)" },
  { id: "py-5", category: "python", level: "medium", prompt: "ผลลัพธ์ของ [x * 2 for x in range(3)] คือข้อใด?", choices: ["[2, 4, 6]", "[0, 2, 4]", "[0, 1, 2]", "[1, 2, 3]"], correctIndex: 1, explanation: "range(3) ให้ 0, 1, 2 เมื่อคูณ 2 จึงได้ [0, 2, 4]" },
  { id: "py-6", category: "python", level: "medium", prompt: "เมธอดใดของ dict ที่ดึงค่าแบบปลอดภัยโดยไม่เกิด KeyError เมื่อไม่มีคีย์?", choices: ["d.find(k)", "d.get(k)", "d.fetch(k)", "d.safe(k)"], correctIndex: 1, explanation: "dict.get(key, default) คืน None หรือค่า default เมื่อไม่พบคีย์" },
  { id: "py-7", category: "python", level: "easy", prompt: "ผลลัพธ์ของ 7 // 2 ใน Python คือข้อใด?", choices: ["3.5", "3", "4", "1"], correctIndex: 1, explanation: "เครื่องหมาย // คือ floor division (หารปัดเศษลง) ได้ 3" },
  { id: "py-8", category: "python", level: "medium", prompt: "คำสั่งใดใช้เปิดไฟล์แล้วปิดให้อัตโนมัติเมื่อจบ block?", choices: ["try open()", "with open(...) as f:", "auto open()", "using open()"], correctIndex: 1, explanation: "Context manager with open(...) ปิดไฟล์ให้อัตโนมัติแม้เกิด exception" },
  { id: "py-9", category: "python", level: "hard", prompt: "ข้อใดคือผลลัพธ์ของ bool([]) และ bool([0]) ตามลำดับ?", choices: ["False, False", "False, True", "True, True", "True, False"], correctIndex: 1, explanation: "list ว่างเป็น False แต่ list ที่มีสมาชิก [0] ไม่ว่างจึงเป็น True" },
  { id: "py-10", category: "python", level: "medium", prompt: "ใน pandas คำสั่งใดใช้ดู 5 แถวแรกของ DataFrame df?", choices: ["df.top()", "df.head()", "df.first()", "df.show()"], correctIndex: 1, explanation: "df.head() แสดง 5 แถวแรกเป็นค่าเริ่มต้น" },
  { id: "py-11", category: "python", level: "hard", prompt: "Decorator ใน Python เขียนด้วยสัญลักษณ์ใดเหนือฟังก์ชัน?", choices: ["#", "$", "@", "&"], correctIndex: 2, explanation: "Decorator ใช้สัญลักษณ์ @ เช่น @staticmethod หรือ @app.route" },

  // Web
  { id: "web-1", category: "web", level: "easy", prompt: "แท็ก HTML ใดเหมาะสำหรับหัวข้อหลักเพียงอันเดียวของหน้าเว็บ?", choices: ["<title>", "<h1>", "<head>", "<header>"], correctIndex: 1, explanation: "<h1> เป็นหัวข้อหลักที่มองเห็นบนหน้าเว็บและสำคัญต่อ SEO/Accessibility" },
  { id: "web-2", category: "web", level: "easy", prompt: "Property CSS ใดใช้จัดวางกล่องแบบ Grid?", choices: ["display: grid", "layout: grid", "position: grid", "flex: grid"], correctIndex: 0, explanation: "display: grid เปิดใช้งาน CSS Grid Layout" },
  { id: "web-3", category: "web", level: "easy", prompt: "คำสั่ง JavaScript ใดใช้ประกาศตัวแปรที่ไม่ต้องการให้ reassign ค่าใหม่?", choices: ["var", "let", "const", "static"], correctIndex: 2, explanation: "const ป้องกันการกำหนดค่าใหม่ให้ตัวแปรอ้างอิงเดิม" },
  { id: "web-4", category: "web", level: "easy", prompt: "Attribute ใดของ <img> ที่จำเป็นสำหรับ Accessibility และ SEO?", choices: ["alt", "name", "role", "meta"], correctIndex: 0, explanation: "alt อธิบายรูปภาพให้ screen reader และ search engine เข้าใจ" },
  { id: "web-5", category: "web", level: "medium", prompt: "ใน JavaScript ผลลัพธ์ของ '5' === 5 คือข้อใด?", choices: ["true", "false", "undefined", "NaN"], correctIndex: 1, explanation: "=== ตรวจทั้งค่าและชนิดข้อมูล string !== number จึงได้ false" },
  { id: "web-6", category: "web", level: "medium", prompt: "Media query ใดใช้ตรวจว่าผู้ใช้ต้องการลดการเคลื่อนไหวของแอนิเมชัน?", choices: ["prefers-no-animation", "prefers-reduced-motion: reduce", "motion: off", "reduced-scroll: true"], correctIndex: 1, explanation: "@media (prefers-reduced-motion: reduce) เป็นมาตรฐานเว็บ" },
  { id: "web-7", category: "web", level: "medium", prompt: "เมธอด Array ใดใน JS สร้างอาเรย์ใหม่โดยแปลงค่าทุกตัว?", choices: ["forEach()", "map()", "push()", "splice()"], correctIndex: 1, explanation: "Array.prototype.map() คืนอาเรย์ใหม่ตามฟังก์ชันแปลงค่า" },
  { id: "web-8", category: "web", level: "easy", prompt: "HTTP Status Code ใดหมายถึง 'ไม่พบหน้าเว็บ'?", choices: ["200", "301", "404", "500"], correctIndex: 2, explanation: "404 Not Found คือไม่พบทรัพยากรที่ร้องขอ" },
  { id: "web-9", category: "web", level: "hard", prompt: "Attribute ใดบน <iframe> ที่จำกัดสิทธิ์ไม่ให้เข้าถึง DOM ของหน้าหลัก?", choices: ["isolated", "sandbox", "restrict", "noaccess"], correctIndex: 1, explanation: "sandbox (โดยไม่ใส่ allow-same-origin) แยก origin ของ iframe ออกจากหน้าหลัก" },
  { id: "web-10", category: "web", level: "medium", prompt: "CSS custom property (ตัวแปร CSS) ต้องขึ้นต้นด้วยสัญลักษณ์ใด?", choices: ["$", "@", "--", "#"], correctIndex: 2, explanation: "CSS variables ขึ้นต้นด้วย -- เช่น --accent: #F28C38" },
  { id: "web-11", category: "web", level: "hard", prompt: "คำสั่ง CSS ใดทำให้กล่องติดอยู่กับหน้าจอเมื่อเลื่อนภายใน parent container?", choices: ["position: fixed", "position: sticky", "position: absolute", "position: static"], correctIndex: 1, explanation: "position: sticky จะติดอยู่กับ viewport ตราบเท่าที่ยังอยู่ในขอบเขตของ parent" },

  // Math
  { id: "math-1", category: "math", level: "easy", prompt: "ค่าของ 12 × 8 เท่ากับเท่าใด?", choices: ["86", "96", "106", "88"], correctIndex: 1, explanation: "12 × 8 = 96" },
  { id: "math-2", category: "math", level: "easy", prompt: "ถ้า 2x + 4 = 14 แล้ว x มีค่าเท่าใด?", choices: ["4", "5", "6", "7"], correctIndex: 1, explanation: "2x = 10 ดังนั้น x = 5" },
  { id: "math-3", category: "math", level: "easy", prompt: "มุมภายในรวมของรูปสามเหลี่ยมเท่ากับกี่องศา?", choices: ["90°", "180°", "270°", "360°"], correctIndex: 1, explanation: "มุมภายในของรูปสามเหลี่ยมรวมกันได้ 180 องศาเสมอ" },
  { id: "math-4", category: "math", level: "easy", prompt: "รากที่สองที่เป็นบวกของ 144 คือข้อใด?", choices: ["11", "12", "13", "14"], correctIndex: 1, explanation: "12 × 12 = 144" },
  { id: "math-5", category: "math", level: "medium", prompt: "สามเหลี่ยมมุมฉากมีด้านประกอบมุมฉากยาว 3 และ 4 หน่วย ด้านตรงข้ามมุมฉากยาวกี่หน่วย?", choices: ["5", "6", "7", "8"], correctIndex: 0, explanation: "ตามทฤษฎีบทพีทาโกรัส √(3² + 4²) = √25 = 5" },
  { id: "math-6", category: "math", level: "medium", prompt: "25% ของ 240 เท่ากับเท่าใด?", choices: ["48", "50", "60", "64"], correctIndex: 2, explanation: "25% = 1/4 ของ 240 คือ 60" },
  { id: "math-7", category: "math", level: "medium", prompt: "ค่าของ 2⁵ เท่ากับเท่าใด?", choices: ["16", "25", "32", "64"], correctIndex: 2, explanation: "2×2×2×2×2 = 32" },
  { id: "math-8", category: "math", level: "easy", prompt: "จำนวนเฉพาะที่น้อยที่สุดคือข้อใด?", choices: ["1", "2", "3", "5"], correctIndex: 1, explanation: "2 เป็นจำนวนเฉพาะที่น้อยที่สุด (และเป็นจำนวนคู่ตัวเดียว)" },
  { id: "math-9", category: "math", level: "hard", prompt: "อนุพันธ์ของ f(x) = x³ คือข้อใด?", choices: ["x²", "2x²", "3x²", "3x³"], correctIndex: 2, explanation: "ใช้กฎเลขชี้กำลัง d/dx (xⁿ) = n·xⁿ⁻¹ ได้ 3x²" },
  { id: "math-10", category: "math", level: "medium", prompt: "ค่าเฉลี่ยเลขคณิตของ 10, 20, 30, 40 คือข้อใด?", choices: ["20", "25", "30", "35"], correctIndex: 1, explanation: "(10 + 20 + 30 + 40) / 4 = 100 / 4 = 25" },
  { id: "math-11", category: "math", level: "hard", prompt: "ค่าของ log₁₀(1000) เท่ากับเท่าใด?", choices: ["2", "3", "4", "10"], correctIndex: 1, explanation: "10³ = 1000 ดังนั้น log₁₀(1000) = 3" },
];

export function selectRoundQuestions(category: QuizCategory, level: QuizLevel): QuizQuestion[] {
  const exact = QUESTION_BANK.filter((q) => q.category === category && q.level === level);
  const sameCategory = QUESTION_BANK.filter((q) => q.category === category && q.level !== level);
  const pool = [...shuffle(exact), ...shuffle(sameCategory)];
  return pool;
}

export function applyAnswerRule(currentScore: number, isCorrect: boolean): { nextScore: number; won: boolean } {
  if (!isCorrect) {
    return { nextScore: 0, won: false };
  }
  const nextScore = currentScore + 1;
  return { nextScore, won: nextScore >= QUIZ_RULES.targetScore };
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
