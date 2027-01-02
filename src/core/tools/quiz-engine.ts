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
  // SQL — Easy (10)
  { id: "sql-1", category: "sql", level: "easy", prompt: "คำสั่ง SQL ใดใช้ดึงข้อมูลจากตาราง?", choices: ["SELECT", "INSERT", "UPDATE", "DROP"], correctIndex: 0, explanation: "SELECT ใช้สำหรับ query ดึงแถวข้อมูลจากตาราง" },
  { id: "sql-2", category: "sql", level: "easy", prompt: "Clause ใดใช้กรองแถวก่อนการ GROUP BY?", choices: ["HAVING", "WHERE", "ORDER BY", "LIMIT"], correctIndex: 1, explanation: "WHERE กรองแถวข้อมูลก่อนจัดกลุ่ม ส่วน HAVING กรองหลัง GROUP BY" },
  { id: "sql-3", category: "sql", level: "easy", prompt: "คำสั่งใดใช้เรียงลำดับผลลัพธ์จากมากไปน้อย?", choices: ["SORT DESC", "ORDER BY col DESC", "GROUP BY DESC", "RANK DESC"], correctIndex: 1, explanation: "ORDER BY <column> DESC เรียงจากมากไปน้อย" },
  { id: "sql-4", category: "sql", level: "easy", prompt: "ฟังก์ชันใดนับจำนวนแถวใน SQL?", choices: ["SUM()", "COUNT()", "TOTAL()", "LEN()"], correctIndex: 1, explanation: "COUNT(*) หรือ COUNT(column) ใช้นับจำนวนแถว" },
  { id: "sql-5", category: "sql", level: "easy", prompt: "คำสั่งใดใช้ตัดค่าซ้ำในผลลัพธ์ SELECT?", choices: ["UNIQUE", "DISTINCT", "SINGLE", "DEDUP"], correctIndex: 1, explanation: "SELECT DISTINCT คืนเฉพาะค่าที่ไม่ซ้ำกัน" },
  { id: "sql-11", category: "sql", level: "easy", prompt: "คำสั่ง DDL ใดใช้สร้างตารางใหม่?", choices: ["MAKE TABLE", "CREATE TABLE", "NEW TABLE", "ADD TABLE"], correctIndex: 1, explanation: "CREATE TABLE เป็นคำสั่ง DDL สำหรับสร้างตารางใหม่" },
  { id: "sql-e7", category: "sql", level: "easy", prompt: "คำสั่งใดใช้เพิ่มแถวข้อมูลใหม่ลงในตาราง?", choices: ["INSERT INTO", "ADD ROW", "APPEND TO", "PUSH INTO"], correctIndex: 0, explanation: "INSERT INTO table_name (...) VALUES (...) ใช้เพิ่มแถวใหม่" },
  { id: "sql-e8", category: "sql", level: "easy", prompt: "Operator ใดใช้ค้นหารูปแบบข้อความ (wildcard) เช่น ขึ้นต้นด้วย 'A'?", choices: ["MATCH", "LIKE", "CONTAINS", "FIND"], correctIndex: 1, explanation: "WHERE name LIKE 'A%' ใช้จับคู่ข้อความด้วย wildcard % และ _" },
  { id: "sql-e9", category: "sql", level: "easy", prompt: "คำสั่งใดใช้แก้ไขค่าข้อมูลที่มีอยู่แล้วในตาราง?", choices: ["MODIFY", "UPDATE", "CHANGE", "ALTER DATA"], correctIndex: 1, explanation: "UPDATE table SET col = value WHERE ... ใช้แก้ไขข้อมูลในแถว" },
  { id: "sql-e10", category: "sql", level: "easy", prompt: "ฟังก์ชันใดใช้หาค่าเฉลี่ยของคอลัมน์ตัวเลข?", choices: ["MEAN()", "AVG()", "MEDIAN()", "MID()"], correctIndex: 1, explanation: "AVG(column) คำนวณค่าเฉลี่ยเลขคณิตโดยไม่นับ NULL" },

  // SQL — Medium (10)
  { id: "sql-6", category: "sql", level: "medium", prompt: "JOIN แบบใดคืนทุกแถวจากตารางซ้ายแม้ไม่มีคู่ในตารางขวา?", choices: ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "CROSS JOIN"], correctIndex: 1, explanation: "LEFT JOIN เก็บทุกแถวของตารางซ้ายและเติม NULL เมื่อไม่พบคู่ฝั่งขวา" },
  { id: "sql-7", category: "sql", level: "medium", prompt: "CTE ใน SQL Server / PostgreSQL ขึ้นต้นด้วยคำสั่งใด?", choices: ["DEFINE", "WITH", "TEMP", "DECLARE"], correctIndex: 1, explanation: "Common Table Expression (CTE) ประกาศด้วย WITH cte_name AS (...)" },
  { id: "sql-8", category: "sql", level: "medium", prompt: "ความต่างระหว่าง UNION กับ UNION ALL คืออะไร?", choices: ["UNION ALL ลบแถวซ้ำ", "UNION ลบแถวซ้ำ ส่วน UNION ALL เก็บทั้งหมด", "UNION เร็วกว่าเสมอ", "ใช้แทน JOIN ได้"], correctIndex: 1, explanation: "UNION จะ deduplicate แถวซ้ำ ส่วน UNION ALL รวมทุกแถวตรงๆ และเร็วกว่า" },
  { id: "sql-10", category: "sql", level: "medium", prompt: "ใน SQL ค่า NULL เปรียบเทียบด้วยเครื่องหมายใดจึงจะถูกต้อง?", choices: ["= NULL", "IS NULL", "== NULL", "EQUALS NULL"], correctIndex: 1, explanation: "ต้องใช้ IS NULL หรือ IS NOT NULL เพราะ NULL = NULL ให้ผลเป็น UNKNOWN" },
  { id: "sql-m5", category: "sql", level: "medium", prompt: "ฟังก์ชันมาตรฐาน SQL ใดคืนค่าที่ไม่ใช่ NULL ตัวแรกจากรายการอาร์กิวเมนต์?", choices: ["FIRST()", "COALESCE()", "NONULL()", "FALLBACK()"], correctIndex: 1, explanation: "COALESCE(a, b, c) คืนค่าที่ไม่เป็น NULL ตัวแรก" },
  { id: "sql-m6", category: "sql", level: "medium", prompt: "Clause ใดใช้กรองผลลัพธ์ของฟังก์ชันรวมกลุ่ม เช่น COUNT(*) > 5?", choices: ["WHERE", "HAVING", "FILTER BY", "CHECK"], correctIndex: 1, explanation: "HAVING ใช้กรองหลัง GROUP BY และรองรับ aggregate functions" },
  { id: "sql-m7", category: "sql", level: "medium", prompt: "ข้อใดคือความต่างระหว่าง DELETE และ TRUNCATE TABLE?", choices: ["TRUNCATE ใส่ WHERE ได้", "DELETE ลบทีละแถวและใส่ WHERE ได้ ส่วน TRUNCATE ล้างทั้งตารางเร็วกว่า", "DELETE ลบโครงสร้างตารางด้วย", "ทั้งสองเหมือนกันทุกประการ"], correctIndex: 1, explanation: "DELETE เป็น DML ที่รองรับ WHERE ส่วน TRUNCATE ล้างทุกแถวในตารางทันที" },
  { id: "sql-m8", category: "sql", level: "medium", prompt: "ใน SQL คำสั่ง CASE WHEN ... THEN ... ELSE ... END ใช้ทำอะไร?", choices: ["สร้างตารางชั่วคราว", "เขียนเงื่อนไข if-else ภายใน query", "วนลูปแถวข้อมูล", "ดักจับ error"], correctIndex: 1, explanation: "CASE expression ใช้แปลงค่าตามเงื่อนไขแบบ if-else ใน SELECT หรือ ORDER BY" },
  { id: "sql-m9", category: "sql", level: "medium", prompt: "FOREIGN KEY มีหน้าที่หลักอะไรในฐานข้อมูลเชิงสัมพันธ์?", choices: ["เรียงลำดับข้อมูลอัตโนมัติ", "รักษาความถูกต้องอ้างอิงระหว่างตาราง (Referential Integrity)", "เข้ารหัสข้อมูล", "ลดขนาดไฟล์ฐานข้อมูล"], correctIndex: 1, explanation: "Foreign Key บังคับให้ค่าในคอลัมน์ต้องตรงกับ Primary/Unique Key ของตารางอ้างอิง" },
  { id: "sql-m10", category: "sql", level: "medium", prompt: "COUNT(*) กับ COUNT(col) ต่างกันอย่างไร?", choices: ["ไม่ต่างกัน", "COUNT(*) นับทุกแถวรวม NULL แต่ COUNT(col) ไม่นับแถวที่ col เป็น NULL", "COUNT(col) เร็วกว่าเสมอ", "COUNT(*) ไม่นับแถวซ้ำ"], correctIndex: 1, explanation: "COUNT(column) ข้ามค่า NULL ส่วน COUNT(*) นับทุกแถวในกลุ่ม" },

  // SQL — Hard (10)
  { id: "sql-9", category: "sql", level: "hard", prompt: "Window Function ใดให้ลำดับต่อเนื่อง 1, 2, 2, 3 โดยไม่ข้ามเลขเมื่อค่าเท่ากัน?", choices: ["ROW_NUMBER()", "RANK()", "DENSE_RANK()", "NTILE()"], correctIndex: 2, explanation: "DENSE_RANK() ไม่ข้ามลำดับเมื่อมีค่าซ้ำ ต่างจาก RANK() ที่จะเป็น 1, 2, 2, 4" },
  { id: "sql-12", category: "sql", level: "hard", prompt: "ใน SQL Server คำสั่งใดใช้จำกัดผลลัพธ์ 10 แถวแรกแบบมาตรฐาน T-SQL?", choices: ["SELECT TOP 10 ...", "SELECT FIRST 10 ...", "SELECT HEAD 10 ...", "SELECT LIMIT 10 ..."], correctIndex: 0, explanation: "MS SQL Server ใช้ SELECT TOP 10 หรือ OFFSET ... FETCH NEXT" },
  { id: "sql-h3", category: "sql", level: "hard", prompt: "ลำดับการทำงานเชิงตรรกะ (Logical Execution Order) ของ SQL ข้อใดถูกต้อง?", choices: ["SELECT → FROM → WHERE → GROUP BY", "FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY", "WHERE → FROM → SELECT → ORDER BY", "FROM → SELECT → WHERE → HAVING"], correctIndex: 1, explanation: "SQL ประมวลผล FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY" },
  { id: "sql-h4", category: "sql", level: "hard", prompt: "Window Function ใดใช้ดึงค่าของแถวก่อนหน้าใน partition เดียวกัน?", choices: ["PREV()", "LAG()", "LEAD()", "PRIOR()"], correctIndex: 1, explanation: "LAG(col, offset) ดึงค่าจากแถวก่อนหน้า ส่วน LEAD() ดึงจากแถวถัดไป" },
  { id: "sql-h5", category: "sql", level: "hard", prompt: "Composite Index บน (a, b) ใน B-Tree มักถูกใช้งานได้มีประสิทธิภาพที่สุดกับเงื่อนไขใด?", choices: ["WHERE b = 10 เพียงอย่างเดียว", "WHERE a = 5 AND b = 10", "WHERE a LIKE '%test%'", "WHERE LOWER(a) = 'x'"], correctIndex: 1, explanation: "B-Tree Composite Index ใช้หลัก Leftmost Prefix จึงต้องมีคอลัมน์นำหน้า (a)" },
  { id: "sql-h6", category: "sql", level: "hard", prompt: "ระดับ Transaction Isolation ใดป้องกัน Phantom Read ได้อย่างสมบูรณ์ตามมาตรฐาน ANSI?", choices: ["READ UNCOMMITTED", "READ COMMITTED", "REPEATABLE READ", "SERIALIZABLE"], correctIndex: 3, explanation: "SERIALIZABLE เป็นระดับสูงสุดที่ป้องกัน Dirty, Non-Repeatable และ Phantom Read" },
  { id: "sql-h7", category: "sql", level: "hard", prompt: "ใน PostgreSQL คำสั่งใดใช้วิเคราะห์แผนการทำงานจริงพร้อมเวลาที่ใช้จริงของ Query?", choices: ["SHOW PLAN", "EXPLAIN ANALYZE", "DESCRIBE EXEC", "TRACE QUERY"], correctIndex: 1, explanation: "EXPLAIN ANALYZE รัน query จริงและแสดงทั้งแผนการทำงานและเวลา/จำนวนแถวจริง" },
  { id: "sql-h8", category: "sql", level: "hard", prompt: "เหตุใด WHERE col NOT IN (subquery) จึงมักคืนผลว่างเมื่อ subquery มีค่า NULL?", choices: ["Syntax error", "เพราะ x != NULL ได้ UNKNOWN ทำให้เงื่อนไขทั้งหมดไม่เป็น TRUE", "SQL ห้ามใช้ NOT IN กับ subquery", "NULL มีค่าเท่ากับ 0"], correctIndex: 1, explanation: "3-valued logic ทำให้ NOT IN ที่มี NULL ประเมินเป็น UNKNOWN ควรใช้ NOT EXISTS แทน" },
  { id: "sql-h9", category: "sql", level: "hard", prompt: "Covering Index (Index-Only Scan) ช่วยลดต้นทุน I/O ได้อย่างไร?", choices: ["ลบข้อมูลซ้ำในตาราง", "เก็บคอลัมน์ที่ query ต้องการครบใน index จึงไม่ต้องไปอ่านตารางหลัก (heap)", "บีบอัดข้อความเป็น gzip", "ปิด Transaction log"], correctIndex: 1, explanation: "Index-Only Scan อ่านข้อมูลทั้งหมดจาก index โดยไม่ต้อง lookup ที่ตารางหลัก" },
  { id: "sql-h10", category: "sql", level: "hard", prompt: "ใน PostgreSQL การใช้คำสั่งใดเพื่อป้องกัน Race Condition เมื่ออ่านแถวแล้วจะอัปเดตต่อใน Transaction เดียวกัน?", choices: ["SELECT ... WITH NOLOCK", "SELECT ... FOR UPDATE", "SELECT ... LOCK READ", "SELECT ... ISOLATE"], correctIndex: 1, explanation: "SELECT ... FOR UPDATE ล็อกแถวระดับ row-level จนกว่า transaction จะ commit/rollback" },

  // Python — Easy (10)
  { id: "py-1", category: "python", level: "easy", prompt: "ชนิดข้อมูลใดใน Python ที่เปลี่ยนแปลงค่าไม่ได้ (Immutable)?", choices: ["list", "dict", "tuple", "set"], correctIndex: 2, explanation: "tuple เป็น immutable ส่วน list, dict, set แก้ไขสมาชิกได้" },
  { id: "py-2", category: "python", level: "easy", prompt: "ผลลัพธ์ของ len([10, 20, 30]) คือข้อใด?", choices: ["2", "3", "30", "Error"], correctIndex: 1, explanation: "list มีสมาชิก 3 ตัว len() จึงคืนค่า 3" },
  { id: "py-3", category: "python", level: "easy", prompt: "คำสั่งใดใช้นิยามฟังก์ชันใน Python?", choices: ["function", "def", "fn", "func"], correctIndex: 1, explanation: "Python ใช้คีย์เวิร์ด def ตามด้วยชื่อฟังก์ชัน" },
  { id: "py-4", category: "python", level: "easy", prompt: "ไลบรารีใดนิยมใช้จัดการตาราง DataFrame ใน Python?", choices: ["pandas", "flask", "tkinter", "re"], correctIndex: 0, explanation: "pandas เป็นไลบรารีหลักสำหรับจัดการข้อมูลแบบตาราง (DataFrame)" },
  { id: "py-7", category: "python", level: "easy", prompt: "ผลลัพธ์ของ 7 // 2 ใน Python คือข้อใด?", choices: ["3.5", "3", "4", "1"], correctIndex: 1, explanation: "เครื่องหมาย // คือ floor division (หารปัดเศษลง) ได้ 3" },
  { id: "py-e6", category: "python", level: "easy", prompt: "เมธอดใดเพิ่มสมาชิก 1 ตัวต่อท้าย list?", choices: ["list.add()", "list.append()", "list.push()", "list.insertLast()"], correctIndex: 1, explanation: "list.append(x) เพิ่มสมาชิก x ต่อท้าย list" },
  { id: "py-e7", category: "python", level: "easy", prompt: "ผลลัพธ์ของ 'py' * 3 ใน Python คือข้อใด?", choices: ["'py3'", "'pypypy'", "TypeError", "'p3y3'"], correctIndex: 1, explanation: "การคูณ string ด้วยจำนวนเต็มเป็นการทำซ้ำ string" },
  { id: "py-e8", category: "python", level: "easy", prompt: "คำสั่งใดใช้ตรวจสอบชนิดข้อมูลของตัวแปร x?", choices: ["typeof(x)", "type(x)", "class(x)", "kind(x)"], correctIndex: 1, explanation: "ฟังก์ชัน built-in type(x) คืนชนิดข้อมูลของวัตถุ x" },
  { id: "py-e9", category: "python", level: "easy", prompt: "คีย์เวิร์ดใดใช้ดักจับข้อผิดพลาดคู่กับ try ใน Python?", choices: ["catch", "except", "rescue", "trap"], correctIndex: 1, explanation: "Python ใช้ try ... except ... finally" },
  { id: "py-e10", category: "python", level: "easy", prompt: "ผลลัพธ์ของ 2 ** 3 ใน Python คือข้อใด?", choices: ["6", "8", "9", "5"], correctIndex: 1, explanation: "** คือตัวดำเนินการยกกำลัง ดังนั้น 2 ** 3 = 8" },

  // Python — Medium (10)
  { id: "py-5", category: "python", level: "medium", prompt: "ผลลัพธ์ของ [x * 2 for x in range(3)] คือข้อใด?", choices: ["[2, 4, 6]", "[0, 2, 4]", "[0, 1, 2]", "[1, 2, 3]"], correctIndex: 1, explanation: "range(3) ให้ 0, 1, 2 เมื่อคูณ 2 จึงได้ [0, 2, 4]" },
  { id: "py-6", category: "python", level: "medium", prompt: "เมธอดใดของ dict ที่ดึงค่าแบบปลอดภัยโดยไม่เกิด KeyError เมื่อไม่มีคีย์?", choices: ["d.find(k)", "d.get(k)", "d.fetch(k)", "d.safe(k)"], correctIndex: 1, explanation: "dict.get(key, default) คืน None หรือค่า default เมื่อไม่พบคีย์" },
  { id: "py-8", category: "python", level: "medium", prompt: "คำสั่งใดใช้เปิดไฟล์แล้วปิดให้อัตโนมัติเมื่อจบ block?", choices: ["try open()", "with open(...) as f:", "auto open()", "using open()"], correctIndex: 1, explanation: "Context manager with open(...) ปิดไฟล์ให้อัตโนมัติแม้เกิด exception" },
  { id: "py-10", category: "python", level: "medium", prompt: "ใน pandas คำสั่งใดใช้ดู 5 แถวแรกของ DataFrame df?", choices: ["df.top()", "df.head()", "df.first()", "df.show()"], correctIndex: 1, explanation: "df.head() แสดง 5 แถวแรกเป็นค่าเริ่มต้น" },
  { id: "py-m5", category: "python", level: "medium", prompt: "ผลลัพธ์ของ 'abcdef'[::-1] คือข้อใด?", choices: ["'abcdef'", "'fedcba'", "'ace'", "IndexError"], correctIndex: 1, explanation: "slice [::-1] ก้าวถอยหลังทีละ 1 จึงกลับลำดับข้อความ" },
  { id: "py-m6", category: "python", level: "medium", prompt: "ฟังก์ชันใดจับคู่สมาชิกจาก 2 list ทีละตำแหน่งเป็น tuple?", choices: ["pair()", "zip()", "merge()", "combine()"], correctIndex: 1, explanation: "zip(list1, list2) คืน iterator ของคู่ tuple ตามตำแหน่ง" },
  { id: "py-m7", category: "python", level: "medium", prompt: "ข้อใดสร้างเซตว่าง (empty set) ใน Python ได้ถูกต้อง?", choices: ["{}", "set()", "[]", "empty_set()"], correctIndex: 1, explanation: "{} สร้าง dict ว่าง ต้องใช้ set() เพื่อสร้างเซตว่าง" },
  { id: "py-m8", category: "python", level: "medium", prompt: "enumerate(['a', 'b']) คืนค่าลำดับแบบใด?", choices: ["[('a', 0), ('b', 1)]", "[(0, 'a'), (1, 'b')]", "[1, 2]", "['0a', '1b']"], correctIndex: 1, explanation: "enumerate() คืนคู่ (index, value) เริ่มต้นที่ 0 โดยค่าเริ่มต้น" },
  { id: "py-m9", category: "python", level: "medium", prompt: "ความต่างระหว่าง list.sort() กับ sorted(list) คือข้อใด?", choices: ["sorted() แก้ไข list เดิม", "list.sort() เรียงในที่เดิมและคืน None ส่วน sorted() คืน list ใหม่", "list.sort() เรียงได้เฉพาะตัวเลข", "ไม่ต่างกัน"], correctIndex: 1, explanation: "list.sort() เป็น in-place method คืน None ส่วน sorted() สร้าง list ใหม่" },
  { id: "py-m10", category: "python", level: "medium", prompt: "ในฟังก์ชัน def f(*args, **kwargs): ตัวแปร kwargs มีชนิดข้อมูลเป็นอะไร?", choices: ["list", "tuple", "dict", "set"], correctIndex: 2, explanation: "*args รับ positional args เป็น tuple ส่วน **kwargs รับ keyword args เป็น dict" },

  // Python — Hard (10)
  { id: "py-9", category: "python", level: "hard", prompt: "ข้อใดคือผลลัพธ์ของ bool([]) และ bool([0]) ตามลำดับ?", choices: ["False, False", "False, True", "True, True", "True, False"], correctIndex: 1, explanation: "list ว่างเป็น False แต่ list ที่มีสมาชิก [0] ไม่ว่างจึงเป็น True" },
  { id: "py-11", category: "python", level: "hard", prompt: "Decorator ใน Python เขียนด้วยสัญลักษณ์ใดเหนือฟังก์ชัน?", choices: ["#", "$", "@", "&"], correctIndex: 2, explanation: "Decorator ใช้สัญลักษณ์ @ เช่น @staticmethod หรือ @functools.lru_cache" },
  { id: "py-h3", category: "python", level: "hard", prompt: "เหตุใดจึงไม่ควรเขียน def add(item, bag=[]): ใน Python?", choices: ["Syntax error", "ค่า default list ถูกสร้างครั้งเดียวตอนนิยามฟังก์ชันและถูกใช้ร่วมกันทุกการเรียก", "list ใช้เป็นพารามิเตอร์ไม่ได้", "ทำให้ช้าลง 10 เท่า"], correctIndex: 1, explanation: "Mutable default argument ถูก evaluate แค่ครั้งเดียวตอนประกาศ def ควรใช้ bag=None แทน" },
  { id: "py-h4", category: "python", level: "hard", prompt: "คีย์เวิร์ด yield ในฟังก์ชัน Python มีผลอย่างไร?", choices: ["หยุดโปรแกรมทันที", "เปลี่ยนฟังก์ชันให้เป็น Generator ที่ส่งค่าทีละตัวแบบ lazy", "ประกาศตัวแปร global", "รันฟังก์ชันแบบ multithread"], correctIndex: 1, explanation: "yield สร้าง generator function ที่ pause และ resume สถานะได้ช่วยประหยัดหน่วยความจำ" },
  { id: "py-h5", category: "python", level: "hard", prompt: "ความต่างระหว่างตัวดำเนินการ == และ is ใน Python คือข้อใด?", choices: ["เหมือนกันทุกกรณี", "== เปรียบเทียบค่า ส่วน is เปรียบเทียบว่าอ้างอิง object ตัวเดียวกันในหน่วยความจำ", "is ใช้กับตัวเลขเท่านั้น", "== เร็วกว่า is เสมอ"], correctIndex: 1, explanation: "is ตรวจ object identity (id(a) == id(b)) เช่น x is None" },
  { id: "py-h6", category: "python", level: "hard", prompt: "GIL (Global Interpreter Lock) ใน CPython ส่งผลต่อการทำงานแบบใดมากที่สุด?", choices: ["I/O-bound async", "CPU-bound multithreading ใน process เดียวกัน", "Multiprocessing", "การอ่านไฟล์ JSON"], correctIndex: 1, explanation: "GIL ยอมให้รัน Python bytecode ได้ทีละ 1 thread ใน CPython จึงจำกัด CPU-bound threads" },
  { id: "py-h7", category: "python", level: "hard", prompt: "เมธอดพิเศษใดทำให้ object รองรับการใช้ร่วมกับคำสั่ง with ... as ...?", choices: ["__start__ และ __stop__", "__enter__ และ __exit__", "__open__ และ __close__", "__init__ และ __del__"], correctIndex: 1, explanation: "Context Manager Protocol ประกอบด้วยเมธอด __enter__ และ __exit__" },
  { id: "py-h8", category: "python", level: "hard", prompt: "การกำหนด __slots__ ใน class ของ Python มีประโยชน์หลักด้านใด?", choices: ["บังคับให้เป็น abstract class", "ลดการใช้ RAM ต่อ instance โดยไม่สร้าง __dict__", "เปิดใช้งาน multithreading", "แปลง class เป็น JSON อัตโนมัติ"], correctIndex: 1, explanation: "__slots__ จองพื้นที่เฉพาะ attribute ที่ระบุ ลด memory overhead ของแต่ละ instance" },
  { id: "py-h9", category: "python", level: "hard", prompt: "ใน Python การตรวจ membership `x in container` ของชนิดใดมีความซับซ้อนเฉลี่ย O(1)?", choices: ["list", "tuple", "set และ dict", "str"], correctIndex: 2, explanation: "set และ dict ใช้ Hash Table ทำให้การค้นหาเฉลี่ยเป็น O(1) ต่างจาก list/tuple ที่เป็น O(n)" },
  { id: "py-h10", category: "python", level: "hard", prompt: "functools.wraps(fn) ในการเขียน decorator มีไว้เพื่ออะไร?", choices: ["ทำให้ฟังก์ชันรันเร็วขึ้น", "รักษาชื่อฟังก์ชัน (__name__) และ docstring ของฟังก์ชันเดิมไว้", "แคชผลลัพธ์อัตโนมัติ", "แปลงฟังก์ชันเป็น async"], correctIndex: 1, explanation: "@wraps(fn) คัดลอก metadata (__name__, __doc__, __wrapped__) จากฟังก์ชันต้นฉบับ" },

  // Web — Easy (10)
  { id: "web-1", category: "web", level: "easy", prompt: "แท็ก HTML ใดเหมาะสำหรับหัวข้อหลักเพียงอันเดียวของหน้าเว็บ?", choices: ["<title>", "<h1>", "<head>", "<header>"], correctIndex: 1, explanation: "<h1> เป็นหัวข้อหลักที่มองเห็นบนหน้าเว็บและสำคัญต่อ SEO/Accessibility" },
  { id: "web-2", category: "web", level: "easy", prompt: "Property CSS ใดใช้จัดวางกล่องแบบ Grid?", choices: ["display: grid", "layout: grid", "position: grid", "flex: grid"], correctIndex: 0, explanation: "display: grid เปิดใช้งาน CSS Grid Layout" },
  { id: "web-3", category: "web", level: "easy", prompt: "คำสั่ง JavaScript ใดใช้ประกาศตัวแปรที่ไม่ต้องการให้ reassign ค่าใหม่?", choices: ["var", "let", "const", "static"], correctIndex: 2, explanation: "const ป้องกันการกำหนดค่าใหม่ให้ตัวแปรอ้างอิงเดิม" },
  { id: "web-4", category: "web", level: "easy", prompt: "Attribute ใดของ <img> ที่จำเป็นสำหรับ Accessibility และ SEO?", choices: ["alt", "name", "role", "meta"], correctIndex: 0, explanation: "alt อธิบายรูปภาพให้ screen reader และ search engine เข้าใจ" },
  { id: "web-8", category: "web", level: "easy", prompt: "HTTP Status Code ใดหมายถึง 'ไม่พบหน้าเว็บ'?", choices: ["200", "301", "404", "500"], correctIndex: 2, explanation: "404 Not Found คือไม่พบทรัพยากรที่ร้องขอ" },
  { id: "web-e6", category: "web", level: "easy", prompt: "แท็ก HTML ใดใช้สร้างลิงก์ไปยังหน้าอื่น?", choices: ["<link>", "<a>", "<href>", "<url>"], correctIndex: 1, explanation: "<a href='...'> ใช้สร้าง hyperlink ในเนื้อหาหน้าเว็บ" },
  { id: "web-e7", category: "web", level: "easy", prompt: "Property CSS ใดใช้กำหนดระยะห่างด้านในระหว่างเนื้อหากับขอบกล่อง?", choices: ["margin", "padding", "gap", "border-spacing"], correctIndex: 1, explanation: "padding คือระยะห่างด้านใน ส่วน margin คือระยะห่างด้านนอก" },
  { id: "web-e8", category: "web", level: "easy", prompt: "ใน JavaScript เมธอดใดใช้แปลง JSON string เป็น Object?", choices: ["JSON.parse()", "JSON.stringify()", "JSON.decode()", "JSON.toObject()"], correctIndex: 0, explanation: "JSON.parse() แปลงสตริง JSON เป็น JavaScript object" },
  { id: "web-e9", category: "web", level: "easy", prompt: "แท็ก Semantic HTML ใดใช้ครอบเมนูนำทางหลักของเว็บ?", choices: ["<menu-bar>", "<nav>", "<links>", "<aside>"], correctIndex: 1, explanation: "<nav> เป็น landmark สำหรับลิงก์นำทางหลัก" },
  { id: "web-e10", category: "web", level: "easy", prompt: "ค่า HTTP Method ใดใช้ดึงข้อมูลโดยไม่ควรเปลี่ยนแปลงสถานะบนเซิร์ฟเวอร์?", choices: ["POST", "GET", "DELETE", "PATCH"], correctIndex: 1, explanation: "GET เป็น safe และ idempotent method สำหรับการอ่านข้อมูล" },

  // Web — Medium (10)
  { id: "web-5", category: "web", level: "medium", prompt: "ใน JavaScript ผลลัพธ์ของ '5' === 5 คือข้อใด?", choices: ["true", "false", "undefined", "NaN"], correctIndex: 1, explanation: "=== ตรวจทั้งค่าและชนิดข้อมูล string !== number จึงได้ false" },
  { id: "web-6", category: "web", level: "medium", prompt: "Media query ใดใช้ตรวจว่าผู้ใช้ต้องการลดการเคลื่อนไหวของแอนิเมชัน?", choices: ["prefers-no-animation", "prefers-reduced-motion: reduce", "motion: off", "reduced-scroll: true"], correctIndex: 1, explanation: "@media (prefers-reduced-motion: reduce) เป็นมาตรฐานเว็บ" },
  { id: "web-7", category: "web", level: "medium", prompt: "เมธอด Array ใดใน JS สร้างอาเรย์ใหม่โดยแปลงค่าทุกตัว?", choices: ["forEach()", "map()", "push()", "splice()"], correctIndex: 1, explanation: "Array.prototype.map() คืนอาเรย์ใหม่ตามฟังก์ชันแปลงค่า" },
  { id: "web-10", category: "web", level: "medium", prompt: "CSS custom property (ตัวแปร CSS) ต้องขึ้นต้นด้วยสัญลักษณ์ใด?", choices: ["$", "@", "--", "#"], correctIndex: 2, explanation: "CSS variables ขึ้นต้นด้วย -- เช่น --accent: #F28C38" },
  { id: "web-m5", category: "web", level: "medium", prompt: "HTTP Status Code ใดหมายถึง Permanent Redirect (ย้าย URL ถาวร)?", choices: ["201", "301", "304", "403"], correctIndex: 1, explanation: "301 Moved Permanently (และ 308) บอกเบราว์เซอร์และ SEO ว่า URL ย้ายถาวร" },
  { id: "web-m6", category: "web", level: "medium", prompt: "Attribute ใดบน <a> เมื่อใช้ target='_blank' เพื่อป้องกัน tabnabbing?", choices: ["rel='safe'", "rel='noopener noreferrer'", "sandbox='link'", "referrer='none'"], correctIndex: 1, explanation: "noopener ป้องกันหน้าใหม่เข้าถึง window.opener" },
  { id: "web-m7", category: "web", level: "medium", prompt: "Core Web Vital ใดวัดความเสถียรของเลย์เอาต์ไม่ให้กระโดดระหว่างโหลด?", choices: ["LCP", "CLS", "TTFB", "FCP"], correctIndex: 1, explanation: "CLS (Cumulative Layout Shift) วัดการขยับของเลย์เอาต์โดยไม่คาดคิด" },
  { id: "web-m8", category: "web", level: "medium", prompt: "Nullish Coalescing Operator (??) ใน JS คืนค่าฝั่งขวาเมื่อฝั่งซ้ายเป็นอะไร?", choices: ["falsy ทุกค่า (รวม 0 และ '')", "null หรือ undefined เท่านั้น", "เฉพาะ undefined", "NaN และ null"], correctIndex: 1, explanation: "a ?? b คืน b เฉพาะเมื่อ a เป็น null หรือ undefined จึงปลอดภัยกับ 0 และ ''" },
  { id: "web-m9", category: "web", level: "medium", prompt: "CSS box-sizing: border-box มีผลอย่างไรกับ width ที่กำหนด?", choices: ["ไม่รวม border", "รวม padding และ border ไว้ใน width ที่กำหนดแล้ว", "ขยายกล่องอัตโนมัติ", "ลบ margin ออก"], correctIndex: 1, explanation: "border-box ทำให้ width/height รวม padding และ border ทำให้คำนวณเลย์เอาต์ง่ายขึ้น" },
  { id: "web-m10", category: "web", level: "medium", prompt: "Event method ใดใน JS ใช้หยุดพฤติกรรมเริ่มต้น เช่น การ submit ฟอร์ม?", choices: ["e.stopPropagation()", "e.preventDefault()", "e.cancelBubble()", "e.abort()"], correctIndex: 1, explanation: "event.preventDefault() หยุด default action ของเบราว์เซอร์" },

  // Web — Hard (10)
  { id: "web-9", category: "web", level: "hard", prompt: "Attribute ใดบน <iframe> ที่จำกัดสิทธิ์ไม่ให้เข้าถึง DOM ของหน้าหลัก?", choices: ["isolated", "sandbox", "restrict", "noaccess"], correctIndex: 1, explanation: "sandbox (โดยไม่ใส่ allow-same-origin) แยก origin ของ iframe ออกจากหน้าหลัก" },
  { id: "web-11", category: "web", level: "hard", prompt: "คำสั่ง CSS ใดทำให้กล่องติดอยู่กับหน้าจอเมื่อเลื่อนภายใน parent container?", choices: ["position: fixed", "position: sticky", "position: absolute", "position: static"], correctIndex: 1, explanation: "position: sticky จะติดอยู่กับ viewport ตราบเท่าที่ยังอยู่ในขอบเขตของ parent" },
  { id: "web-h3", category: "web", level: "hard", prompt: "HTTP Header ใดใช้กำหนดแหล่งที่มาของสคริปต์และทรัพยากรที่อนุญาตเพื่อลดความเสี่ยง XSS?", choices: ["X-Powered-By", "Content-Security-Policy", "Accept-Encoding", "ETag"], correctIndex: 1, explanation: "Content-Security-Policy (CSP) จำกัด origin ของ script/style/frame ที่รันได้" },
  { id: "web-h4", category: "web", level: "hard", prompt: "ใน JavaScript Event Loop งานใน Microtask Queue (เช่น Promise.then) จะทำงานเมื่อใด?", choices: ["หลัง setTimeout(fn, 0) เสมอ", "ทันทีหลัง Call Stack ว่างและก่อน Macrotask ถัดไป", "หลัง requestAnimationFrame", "ทำงานพร้อมกันใน thread อื่น"], correctIndex: 1, explanation: "Microtask queue ถูก drain จนหมดก่อนที่ Event Loop จะหยิบ Macrotask ถัดไป" },
  { id: "web-h5", category: "web", level: "hard", prompt: "Cookie Flag ใดที่ป้องกันไม่ให้ JavaScript อ่านค่าคุกกี้ผ่าน document.cookie?", choices: ["Secure", "HttpOnly", "SameSite=Lax", "Path=/"], correctIndex: 1, explanation: "HttpOnly ป้องกัน XSS อ่าน session cookie จากฝั่ง client script" },
  { id: "web-h6", category: "web", level: "hard", prompt: "Core Web Vital ใดที่แทนที่ FID เพื่อวัดความลื่นไหลของการตอบสนองต่อการคลิก/พิมพ์ทั้งหน้า?", choices: ["LCP", "INP", "CLS", "TBT"], correctIndex: 1, explanation: "INP (Interaction to Next Paint) วัดเวลาตอบสนองของการโต้ตอบตลอดอายุของหน้า" },
  { id: "web-h7", category: "web", level: "hard", prompt: "CSS Property ใดทำให้เกิด Stacking Context ใหม่ได้แม้ไม่ได้ตั้ง z-index?", choices: ["color: red", "opacity: 0.99 หรือ transform: translateZ(0)", "font-weight: 700", "text-align: center"], correctIndex: 1, explanation: "opacity < 1, transform, filter, isolation: isolate ล้วนสร้าง stacking context ใหม่" },
  { id: "web-h8", category: "web", level: "hard", prompt: "ข้อใดคือวิธีที่ถูกต้องในการป้องกัน Clickjacking ด้วย CSP สมัยใหม่?", choices: ["script-src 'none'", "frame-ancestors 'none' หรือ 'self'", "default-src 'self'", "object-src 'none'"], correctIndex: 1, explanation: "CSP directive frame-ancestors ควบคุมว่าเว็บอื่นสามารถฝังหน้าของเราใน iframe ได้หรือไม่" },
  { id: "web-h9", category: "web", level: "hard", prompt: "ใน WCAG 2.1 ระดับ AA อัตราส่วนความคมชัดสี (Contrast Ratio) ขั้นต่ำสำหรับข้อความขนาดปกติคือเท่าใด?", choices: ["2.5:1", "3.0:1", "4.5:1", "7.0:1"], correctIndex: 2, explanation: "WCAG AA กำหนดขั้นต่ำ 4.5:1 สำหรับข้อความปกติ และ 3:1 สำหรับข้อความขนาดใหญ่/UI" },
  { id: "web-h10", category: "web", level: "hard", prompt: "CSS Selector ใดที่มี Specificity สูงที่สุด?", choices: [".card .title", "#hero h1", "article > h1.title", "body main div p"], correctIndex: 1, explanation: "ID selector (#hero) มีน้ำหนัก (1,0,0) สูงกว่า class (0,1,0) และ element (0,0,1)" },

  // Math — Easy (10)
  { id: "math-1", category: "math", level: "easy", prompt: "ค่าของ 12 × 8 เท่ากับเท่าใด?", choices: ["86", "96", "106", "88"], correctIndex: 1, explanation: "12 × 8 = 96" },
  { id: "math-2", category: "math", level: "easy", prompt: "ถ้า 2x + 4 = 14 แล้ว x มีค่าเท่าใด?", choices: ["4", "5", "6", "7"], correctIndex: 1, explanation: "2x = 10 ดังนั้น x = 5" },
  { id: "math-3", category: "math", level: "easy", prompt: "มุมภายในรวมของรูปสามเหลี่ยมเท่ากับกี่องศา?", choices: ["90°", "180°", "270°", "360°"], correctIndex: 1, explanation: "มุมภายในของรูปสามเหลี่ยมรวมกันได้ 180 องศาเสมอ" },
  { id: "math-4", category: "math", level: "easy", prompt: "รากที่สองที่เป็นบวกของ 144 คือข้อใด?", choices: ["11", "12", "13", "14"], correctIndex: 1, explanation: "12 × 12 = 144" },
  { id: "math-8", category: "math", level: "easy", prompt: "จำนวนเฉพาะที่น้อยที่สุดคือข้อใด?", choices: ["1", "2", "3", "5"], correctIndex: 1, explanation: "2 เป็นจำนวนเฉพาะที่น้อยที่สุด (และเป็นจำนวนคู่ตัวเดียว)" },
  { id: "math-e6", category: "math", level: "easy", prompt: "พื้นที่สี่เหลี่ยมผืนผ้ากว้าง 7 ซม. ยาว 9 ซม. เท่ากับกี่ ตร.ซม.?", choices: ["32", "56", "63", "72"], correctIndex: 2, explanation: "พื้นที่ = กว้าง × ยาว = 7 × 9 = 63 ตร.ซม." },
  { id: "math-e7", category: "math", level: "easy", prompt: "ค่าของ 3/4 ในรูปทศนิยมคือข้อใด?", choices: ["0.25", "0.5", "0.75", "0.8"], correctIndex: 2, explanation: "3 ÷ 4 = 0.75" },
  { id: "math-e8", category: "math", level: "easy", prompt: "10% ของ 450 เท่ากับเท่าใด?", choices: ["4.5", "45", "50", "405"], correctIndex: 1, explanation: "10% ของ 450 = 450 × 0.10 = 45" },
  { id: "math-e9", category: "math", level: "easy", prompt: "ค่าของ (-5) + 12 เท่ากับเท่าใด?", choices: ["-17", "-7", "7", "17"], correctIndex: 2, explanation: "12 - 5 = 7" },
  { id: "math-e10", category: "math", level: "easy", prompt: "ห.ร.ม. ของ 12 และ 18 คือข้อใด?", choices: ["2", "3", "6", "9"], correctIndex: 2, explanation: "ตัวหารร่วมที่มากที่สุดของ 12 และ 18 คือ 6" },

  // Math — Medium (10)
  { id: "math-5", category: "math", level: "medium", prompt: "สามเหลี่ยมมุมฉากมีด้านประกอบมุมฉากยาว 3 และ 4 หน่วย ด้านตรงข้ามมุมฉากยาวกี่หน่วย?", choices: ["5", "6", "7", "8"], correctIndex: 0, explanation: "ตามทฤษฎีบทพีทาโกรัส √(3² + 4²) = √25 = 5" },
  { id: "math-6", category: "math", level: "medium", prompt: "25% ของ 240 เท่ากับเท่าใด?", choices: ["48", "50", "60", "64"], correctIndex: 2, explanation: "25% = 1/4 ของ 240 คือ 60" },
  { id: "math-7", category: "math", level: "medium", prompt: "ค่าของ 2⁵ เท่ากับเท่าใด?", choices: ["16", "25", "32", "64"], correctIndex: 2, explanation: "2×2×2×2×2 = 32" },
  { id: "math-10", category: "math", level: "medium", prompt: "ค่าเฉลี่ยเลขคณิตของ 10, 20, 30, 40 คือข้อใด?", choices: ["20", "25", "30", "35"], correctIndex: 1, explanation: "(10 + 20 + 30 + 40) / 4 = 100 / 4 = 25" },
  { id: "math-m5", category: "math", level: "medium", prompt: "ผลบวกของ 1 + 2 + 3 + ... + 10 เท่ากับเท่าใด?", choices: ["45", "50", "55", "60"], correctIndex: 2, explanation: "ใช้สูตร n(n+1)/2 = 10 × 11 / 2 = 55" },
  { id: "math-m6", category: "math", level: "medium", prompt: "ค.ร.น. ของ 6 และ 8 คือข้อใด?", choices: ["12", "16", "24", "48"], correctIndex: 2, explanation: "พหุคูณร่วมที่น้อยที่สุดของ 6 และ 8 คือ 24" },
  { id: "math-m7", category: "math", level: "medium", prompt: "ถ้าความน่าจะเป็นที่ฝนจะตกคือ 0.35 ความน่าจะเป็นที่ฝนจะไม่ตกคือเท่าใด?", choices: ["0.35", "0.55", "0.65", "0.75"], correctIndex: 2, explanation: "P(ไม่เกิด) = 1 - 0.35 = 0.65" },
  { id: "math-m8", category: "math", level: "medium", prompt: "ค่าของ 5! (5 แฟกทอเรียล) เท่ากับเท่าใด?", choices: ["25", "60", "120", "240"], correctIndex: 2, explanation: "5! = 5 × 4 × 3 × 2 × 1 = 120" },
  { id: "math-m9", category: "math", level: "medium", prompt: "มัธยฐาน (Median) ของชุดข้อมูล 3, 7, 9, 15, 21 คือข้อใด?", choices: ["7", "9", "11", "15"], correctIndex: 1, explanation: "ข้อมูลเรียงแล้ว 5 ตัว ค่าตรงกลางตำแหน่งที่ 3 คือ 9" },
  { id: "math-m10", category: "math", level: "medium", prompt: "สมการ x² - 9 = 0 มีคำตอบเป็นจำนวนจริงกี่ค่า?", choices: ["0 ค่า", "1 ค่า", "2 ค่า", "3 ค่า"], correctIndex: 2, explanation: "x = 3 และ x = -3 รวม 2 ค่า" },

  // Math — Hard (10)
  { id: "math-9", category: "math", level: "hard", prompt: "อนุพันธ์ของ f(x) = x³ คือข้อใด?", choices: ["x²", "2x²", "3x²", "3x³"], correctIndex: 2, explanation: "ใช้กฎเลขชี้กำลัง d/dx (xⁿ) = n·xⁿ⁻¹ ได้ 3x²" },
  { id: "math-11", category: "math", level: "hard", prompt: "ค่าของ log₁₀(1000) เท่ากับเท่าใด?", choices: ["2", "3", "4", "10"], correctIndex: 1, explanation: "10³ = 1000 ดังนั้น log₁₀(1000) = 3" },
  { id: "math-h3", category: "math", level: "hard", prompt: "ค่าของ log₂(64) เท่ากับเท่าใด?", choices: ["5", "6", "7", "8"], correctIndex: 1, explanation: "2⁶ = 64 ดังนั้น log₂(64) = 6" },
  { id: "math-h4", category: "math", level: "hard", prompt: "จำนวนวิธีเลือกของ 2 ชิ้นจากทั้งหมด 5 ชิ้นแบบไม่สนใจลำดับ C(5, 2) เท่ากับเท่าใด?", choices: ["8", "10", "15", "20"], correctIndex: 1, explanation: "C(5,2) = 5! / (2!·3!) = (5×4)/2 = 10" },
  { id: "math-h5", category: "math", level: "hard", prompt: "ค่าของ sin(30°) + cos(60°) เท่ากับเท่าใด?", choices: ["0.5", "1", "√3/2", "√2"], correctIndex: 1, explanation: "sin(30°) = 0.5 และ cos(60°) = 0.5 รวมกันได้ 1" },
  { id: "math-h6", category: "math", level: "hard", prompt: "ปริพันธ์ไม่จำกัดเขต ∫ 2x dx เท่ากับข้อใด?", choices: ["x + C", "x² + C", "2x² + C", "x²/2 + C"], correctIndex: 1, explanation: "อนุพันธ์ของ x² + C คือ 2x" },
  { id: "math-h7", category: "math", level: "hard", prompt: "ดีเทอร์มิแนนต์ (Determinant) ของเมทริกซ์ [[3, 2], [1, 4]] เท่ากับเท่าใด?", choices: ["8", "10", "12", "14"], correctIndex: 1, explanation: "det = (3×4) - (2×1) = 12 - 2 = 10" },
  { id: "math-h8", category: "math", level: "hard", prompt: "ผลบวกอนุกรมเรขาคณิตอนันต์ 1 + 1/2 + 1/4 + 1/8 + ... เท่ากับเท่าใด?", choices: ["1.5", "2", "2.5", "อนันต์"], correctIndex: 1, explanation: "S∞ = a / (1 - r) = 1 / (1 - 0.5) = 2" },
  { id: "math-h9", category: "math", level: "hard", prompt: "ความชันของเส้นตรง 3x - y + 5 = 0 คือเท่าใด?", choices: ["-3", "3", "5", "1/3"], correctIndex: 1, explanation: "จัดรูปเป็น y = 3x + 5 จะได้ความชัน m = 3" },
  { id: "math-h10", category: "math", level: "hard", prompt: "ถ้าทอยลูกเต๋าเที่ยงตรง 2 ลูกพร้อมกัน ความน่าจะเป็นที่ผลรวมแต้มเท่ากับ 7 คือเท่าใด?", choices: ["1/12", "1/6", "1/9", "7/36"], correctIndex: 1, explanation: "มี 6 คู่จาก 36 กรณี (1+6, 2+5, 3+4, 4+3, 5+2, 6+1) = 6/36 = 1/6" },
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
