"use client";
import React, { useRef, useEffect, useState, useId } from "react";
import { useToast } from "../context/toastContext";
import type { CodeBlock, BlockFields } from "../../lib/blocks/types";
import Prism from "prismjs";
import "prismjs/themes/prism-tomorrow.css"; // Dark theme
import "prismjs/components/prism-javascript.min.js"; 
import "prismjs/components/prism-typescript.min.js";
import "prismjs/components/prism-jsx.min.js";
import "prismjs/components/prism-tsx.min.js";
import "prismjs/components/prism-css.min.js";
import "prismjs/components/prism-json.min.js";
import "prismjs/components/prism-bash.min.js";

// Prism highlights every code block on the page shortly after it loads (on the next frame) unless
// `manual` is set by then. That would rewrite code blocks before React hydrates them, so turn it off
// here; each BlockCode highlights its own element. Prism checks the flag when the callback runs, so
// this works whatever order the bundler evaluates modules in.
Prism.manual = true;
/**
 * @component BlockCode
 * @description Interactive code block with syntax highlighting, copy functionality, and expandable modal view
 * @category blocks
 * 
 * @param {Object} data - Code block data
 * @param {string} data.code - The code content to display
 * @param {string} data.title - Optional title for the code block
 * @param {string} data.language - Programming language for syntax highlighting (default: "javascript")
 * @param {string} data.embedurl - Optional embed URL for iframe
 * @param {number} maxHeight - Maximum height in pixels before showing expand button (default: 400)
 * 
 * @example
 * // Code block with syntax highlighting
 * <BlockCode 
 *   data={{
 *     code: "console.log('Hello World');",
 *     title: "Basic JavaScript",
 *     language: "javascript"
 *   }}
 *   maxHeight={300}
 * />
 * @example
 * // TypeScript code block with embed URL
 * <BlockCode
 *   data={{
 *     code: "const greet = (name: string): string => `Hello, ${name}`;",
 *     title: "TypeScript Greeting",
 *     language: "typescript",
 *     embedurl: "https://codepen.io/example/embed",
 *   }}
 * />
 */
export const BlockCode = ({ data, maxHeight = 400 }: { data: BlockFields<CodeBlock>; maxHeight?: number }) => {
  const codeRef = useRef<HTMLElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const { showSuccess, showError } = useToast();
  
  // Unique per block for view-transition-name (useId's colons aren't valid there).
  const uniqueId = `code-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  // Highlight only this block: highlightAll() would also rewrite other code blocks on the page,
  // including ones that have not hydrated yet (a hydration mismatch).
  useEffect(() => {
    const el = codeRef.current;
    if (!el) return;
    const timer = setTimeout(() => Prism.highlightElement(el), 0);
    return () => clearTimeout(timer);
  }, [data.code, data.language]);

  const copyToClipboard = () => {
    if (codeRef.current) {
      navigator.clipboard.writeText(codeRef.current.innerText)
        .then(() => {
          showSuccess("Code copied to clipboard!");
        })
        .catch(() => {
          showError("Failed to copy code.");
        });
    }
  };

  const handleExpand = () => {
    // Use View Transition API if available
    if (document.startViewTransition) {
      document.startViewTransition(() => {
        setIsExpanded(true);
      });
    } else {
      setIsExpanded(true);
    }
  };

  const handleCollapse = () => {
    // Use View Transition API if available
    if (document.startViewTransition) {
      document.startViewTransition(() => {
        setIsExpanded(false);
      });
    } else {
      setIsExpanded(false);
    }
  };

  // Handle escape key to close expanded view
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isExpanded) {
        handleCollapse();
      }
    };

    if (isExpanded) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden'; // Prevent body scroll
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isExpanded]);

  return (
    <>
      {data.embedurl && <iframe src={data.embedurl} title={data.title || "Embedded code"} className="w-full aspect-video border-0" loading="lazy" />}
      
      <div 
        className={`
          ${isExpanded 
            ? 'fixed inset-0 z-50 bg-black/80 backdrop-blur-sm' 
            : 'relative mx-auto max-w-prose'
          }
        `}
        style={{
          viewTransitionName: `code-container-${uniqueId}`
        }}
      >
        <div 
          className={`
            p-4 rounded-md transition-all duration-300
            ${isExpanded 
              ? 'h-full w-full max-w-none m-4' 
              : ''
            }
          `}
        >
          <div className="flex justify-between items-center mb-2">
            {data.title && (
              <span style={{ color: 'var(--subtext-color)' }}>
                {data.title}
              </span>
            )}
            <div className="flex gap-2">
              {isExpanded ? (
                <button
                  className="px-3 py-1 text-sm rounded-md"
                  onClick={handleCollapse}
                  style={{
                    color: 'var(--text-color)',
                    backgroundColor: 'var(--surface1)',
                  }}
                >
                  Collapse
                </button>
              ) : (
                <button
                  className="px-3 py-1 text-sm rounded-md"
                  onClick={handleExpand}
                  style={{
                    color: 'var(--text-color)',
                    backgroundColor: 'var(--surface1)',
                  }}
                >
                  Expand
                </button>
              )}
              <button
                className="px-3 py-1 text-sm rounded-md"
                onClick={copyToClipboard}
                style={{
                  color: 'var(--text-color)',
                  backgroundColor: 'var(--surface1)',
                }}
              >
                Copy
              </button>
            </div>
          </div>
          
          <div className="overflow-hidden">
            {data.code && (
              <pre  
                ref={preRef}
                style={{
                  backgroundColor: 'var(--body-background-color)',
                  maxHeight: isExpanded ? 'calc(100vh - 120px)' : `${maxHeight}px`,
                  viewTransitionName: `code-block-${uniqueId}`
                }}
                className={`p-4 rounded-md text-sm overflow-y-auto language-${data.language || "javascript"}`}
              >
                <code ref={codeRef}>{data.code}</code>
              </pre>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default BlockCode;
