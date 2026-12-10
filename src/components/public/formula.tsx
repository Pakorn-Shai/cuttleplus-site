import katex from "katex";
import "katex/dist/katex.min.css";

export function Formula({ tex }: { tex: string }) {
  const html = katex.renderToString(tex, { displayMode: true, throwOnError: false, trust: false, maxExpand: 200, maxSize: 20 });
  return <div className="formula-display" dangerouslySetInnerHTML={{ __html: html }} />;
}
