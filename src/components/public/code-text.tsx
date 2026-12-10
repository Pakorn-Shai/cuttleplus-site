import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import python from "highlight.js/lib/languages/python";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";

hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("json", json);
hljs.registerLanguage("python", python);
hljs.registerLanguage("sql", sql);
hljs.registerLanguage("typescript", typescript);

export function CodeText({ source, language }: { source: string; language: string }) {
  const dialect = language.toLowerCase().trim();
  const name = ["tsql", "postgresql", "sqlite", "mysql", "duckdb"].includes(dialect) ? "sql" : dialect;
  if (source.length > 25000 || !hljs.getLanguage(name)) return <code>{source}</code>;
  return <code dangerouslySetInnerHTML={{ __html: hljs.highlight(source, { language: name, ignoreIllegals: true }).value }} />;
}
