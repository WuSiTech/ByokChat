"use client";

import { useEffect, useState, type ComponentType } from "react";

/**
 * Renders message text immediately as plain text, then upgrades to full
 * markdown once the renderer module (react-markdown + remark/rehype) has been
 * fetched. Keeps the markdown pipeline out of the initial chat bundle.
 */
export function MarkdownContent({ content }: { content: string }) {
  const [Renderer, setRenderer] = useState<ComponentType<{
    content: string;
  }> | null>(null);

  useEffect(() => {
    let cancelled = false;
    import("./MarkdownRenderer").then((mod) => {
      if (!cancelled) setRenderer(() => mod.MarkdownRenderer);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!Renderer) {
    return <div className="whitespace-pre-wrap break-words">{content}</div>;
  }

  return <Renderer content={content} />;
}
