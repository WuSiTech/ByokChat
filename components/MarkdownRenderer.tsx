import { memo, useEffect, useMemo, useState, type ComponentType } from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import dynamic from "next/dynamic";
import { Copy, Check } from "lucide-react";
import { Button } from "./ui/button";

// KaTeX styles ship with this module instead of the global stylesheet, so only
// routes that actually render markdown have to download them.
import "katex/dist/katex.min.css";

// Diagrams are only fetched when a ```mermaid block shows up.
const MermaidDiagram = dynamic(
  () => import("./MermaidDiagram").then((m) => m.MermaidDiagram),
  {
    ssr: false,
    loading: () => (
      <div className="my-4 h-24 animate-pulse rounded-lg bg-muted/40" />
    ),
  }
);


interface MarkdownRendererProps {
  content: string;
}

type RehypePlugins = NonNullable<
  React.ComponentProps<typeof ReactMarkdown>["rehypePlugins"]
>;

export const MarkdownRenderer = memo(
  function MarkdownRenderer({ content }: MarkdownRendererProps) {
    const processedContent = useMemo(() => {
      let processed = content;

      processed = processed.replace(/\\\[([\s\S]*?)\\\]/g, (match, p1) => {
        return "\n$$" + p1.trim() + "$$\n";
      });

      processed = processed.replace(/\\\(([\s\S]*?)\\\)/g, (match, p1) => {
        return "$" + p1.trim() + "$";
      });

      processed = processed.replace(/\$\$\s*\d+\s*\$/g, "");

      processed = processed.replace(/([^\n])\$\$/g, "$1\n$$");
      processed = processed.replace(/\$\$([^\n])/g, "$$\n$1");

      return processed;
    }, [content]);

    // KaTeX's renderer is ~74 KB gzip. Messages without math never fetch it.
    const hasMath = useMemo(
      () => /\$[\s\S]*?\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/.test(content),
      [content]
    );
    const [katexPlugin, setKatexPlugin] = useState<
      RehypePlugins[number] | null
    >(null);

    useEffect(() => {
      if (!hasMath) return;
      let cancelled = false;
      import("rehype-katex").then((mod) => {
        if (!cancelled) setKatexPlugin(() => mod.default as any);
      });
      return () => {
        cancelled = true;
      };
    }, [hasMath]);

    const rehypePlugins = useMemo<RehypePlugins>(
      () => (katexPlugin ? [katexPlugin, rehypeRaw] : [rehypeRaw]),
      [katexPlugin]
    );

    return (
      <div className="markdown-content w-full max-w-full min-w-0">
        <ReactMarkdown
          remarkPlugins={[remarkMath, remarkGfm]}
          rehypePlugins={rehypePlugins}
          components={{
            code({ node, className, children, ...props }: any) {
              const match = /language-(\w+)/.exec(className || "");
              const language = match ? match[1] : "";
              const code = String(children).replace(/\n$/, "");
              const inline = !className;

              if (inline) {
                return (
                  <code
                    className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono"
                    {...props}
                  >
                    {children}
                  </code>
                );
              }

              if (language === "mermaid") {
                return <MermaidDiagram code={code} />;
              }

              return <CodeBlock language={language} code={code} />;
            },
            table({ node, children, ...props }: any) {
              return (
                <div className="my-4 sm:my-6 w-full max-w-full overflow-hidden">
                  <div className="border rounded-lg shadow-sm overflow-hidden">
                    <div className="overflow-x-auto overflow-y-auto max-h-[400px] sm:max-h-[600px] relative scrollbar-thin">
                      <table
                        className="w-full divide-y divide-border min-w-max"
                        {...props}
                      >
                        {children}
                      </table>
                    </div>
                  </div>
                </div>
              );
            },
            thead({ node, children, ...props }: any) {
              return (
                <thead className="bg-muted sticky top-0 z-10" {...props}>
                  {children}
                </thead>
              );
            },
            tbody({ node, children, ...props }: any) {
              return (
                <tbody
                  className="bg-background divide-y divide-border"
                  {...props}
                >
                  {children}
                </tbody>
              );
            },
            tr({ node, children, ...props }: any) {
              return (
                <tr className="hover:bg-muted/30 transition-colors" {...props}>
                  {children}
                </tr>
              );
            },
            th({ node, children, ...props }: any) {
              return (
                <th
                  className="px-3 py-2 sm:px-4 sm:py-2.5 md:px-6 md:py-3 text-left text-[10px] xs:text-xs font-bold text-foreground uppercase tracking-wider border-r border-border last:border-r-0 whitespace-nowrap bg-muted/80"
                  {...props}
                >
                  {children}
                </th>
              );
            },
            td({ node, children, ...props }: any) {
              return (
                <td
                  className="px-3 py-2 sm:px-4 sm:py-3 md:px-6 md:py-4 text-[10px] xs:text-xs sm:text-sm text-foreground border-r border-border last:border-r-0 whitespace-nowrap"
                  {...props}
                >
                  {children}
                </td>
              );
            },
            p({ node, children, ...props }: any) {
              return (
                <p className="my-2 sm:my-3 leading-relaxed" {...props}>
                  {children}
                </p>
              );
            },
            ul({ node, children, ...props }: any) {
              return (
                <ul
                  className="my-2 sm:my-3 ml-4 sm:ml-6 list-disc space-y-1 sm:space-y-2"
                  {...props}
                >
                  {children}
                </ul>
              );
            },
            ol({ node, children, ...props }: any) {
              return (
                <ol
                  className="my-2 sm:my-3 ml-4 sm:ml-6 list-decimal space-y-1 sm:space-y-2"
                  {...props}
                >
                  {children}
                </ol>
              );
            },
            li({ node, children, ...props }: any) {
              return (
                <li className="leading-relaxed" {...props}>
                  {children}
                </li>
              );
            },
            h1({ node, children, ...props }: any) {
              return (
                <h1
                  className="text-lg sm:text-xl md:text-2xl font-bold mt-4 sm:mt-5 md:mt-6 mb-3 sm:mb-4"
                  {...props}
                >
                  {children}
                </h1>
              );
            },
            h2({ node, children, ...props }: any) {
              return (
                <h2
                  className="text-base sm:text-lg md:text-xl font-bold mt-3 sm:mt-4 md:mt-5 mb-2 sm:mb-3"
                  {...props}
                >
                  {children}
                </h2>
              );
            },
            h3({ node, children, ...props }: any) {
              return (
                <h3
                  className="text-sm sm:text-base md:text-lg font-semibold mt-3 sm:mt-4 mb-2"
                  {...props}
                >
                  {children}
                </h3>
              );
            },
            h4({ node, children, ...props }: any) {
              return (
                <h4
                  className="text-sm sm:text-base font-semibold mt-2 sm:mt-3 mb-1.5 sm:mb-2"
                  {...props}
                >
                  {children}
                </h4>
              );
            },
            blockquote({ node, children, ...props }: any) {
              return (
                <blockquote
                  className="border-l-2 sm:border-l-4 border-primary pl-3 sm:pl-4 py-1.5 sm:py-2 my-3 sm:my-4 italic text-muted-foreground bg-muted/30 rounded-r text-xs sm:text-sm"
                  {...props}
                >
                  {children}
                </blockquote>
              );
            },
            a({ node, children, href, ...props }) {
              return (
                <a
                  href={href}
                  className="text-primary hover:underline font-medium"
                  target="_blank"
                  rel="noopener noreferrer"
                  {...props}
                >
                  {children}
                </a>
              );
            },
            hr({ node, ...props }: any) {
              return <hr className="my-6 border-border" {...props} />;
            },
          }}
        >
          {processedContent}
        </ReactMarkdown>
      </div>
    );
  },
  (prevProps, nextProps) => {
    return prevProps.content === nextProps.content;
  }
);

const CodeBlock = memo(
  function CodeBlock({ language, code }: { language: string; code: string }) {
    const [copied, setCopied] = useState(false);
    // highlight.js + 18 grammars are ~130 KB gzip; load them on first code block.
    const [Highlighter, setHighlighter] = useState<ComponentType<{
      language: string;
      code: string;
    }> | null>(null);

    useEffect(() => {
      let cancelled = false;
      import("./CodeHighlighter").then((mod) => {
        if (!cancelled) setHighlighter(() => mod.CodeHighlighter);
      });
      return () => {
        cancelled = true;
      };
    }, []);

    const handleCopy = () => {
      navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    };

    return (
      <div className="relative group my-3 sm:my-4 max-w-full overflow-hidden">
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-2 right-2 h-6 w-6 sm:h-8 sm:w-8 opacity-0 group-hover:opacity-100 transition-opacity z-10 bg-background/80 hover:bg-background"
          onClick={handleCopy}
        >
          {copied ? (
            <Check className="h-3 w-3 sm:h-4 sm:w-4" />
          ) : (
            <Copy className="h-3 w-3 sm:h-4 sm:w-4" />
          )}
        </Button>
        <div className="overflow-x-auto rounded-md sm:rounded-lg max-w-full scrollbar-thin">
          {Highlighter ? (
            <Highlighter language={language || "text"} code={code} />
          ) : (
            <pre className="m-0 rounded-md p-3 text-xs sm:text-sm">
              <code>{code}</code>
            </pre>
          )}
        </div>
      </div>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.language === nextProps.language &&
      prevProps.code === nextProps.code
    );
  }
);
