import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';

interface MarkdownMessageProps {
  content: string;
  isUser?: boolean;
}

/**
 * Preprocesses markdown content to fix formatting issues
 * - Adds line breaks before list items if missing
 * - Normalizes spacing
 * - Converts plain URLs to markdown links for better detection
 * - Fixes numbered lists without line breaks
 */
function preprocessMarkdown(content: string): string {
  let processed = content;
  
  // Fix numbered lists that are missing line breaks
  // Match patterns like "...text1. Item" or "...text2. Item" 
  // and add a line break before the number
  processed = processed.replace(/([^\n])(\d+\.\s+)/g, '$1\n$2');
  
  // Add line break before list items that don't have one
  // Match: any character followed by * (list marker) without a newline between
  processed = processed.replace(/([^\n])\* {3}/g, '$1\n* ');
  
  // Also handle cases where there's no triple space after *
  processed = processed.replace(/([^\n])\* {1,2}(?=\*\*)/g, '$1\n* ');
  
  // Normalize multiple consecutive line breaks to max 2
  processed = processed.replace(/\n{3,}/g, '\n\n');
  
  // Optional: Convert plain URLs to clickable links if they're not already in markdown format
  // This regex matches URLs that are NOT already in markdown link format [text](url)
  // Match http(s) URLs that are standalone
  processed = processed.replace(
    /(?<!\()https?:\/\/[^\s<>)]+(?!\))/g,
    (url) => {
      // Clean up trailing punctuation that shouldn't be part of the URL
      const cleanUrl = url.replace(/[.,;:!?]+$/, '');
      const trailingPunc = url.slice(cleanUrl.length);
      return `<${cleanUrl}>${trailingPunc}`;
    }
  );
  
  return processed;
}

/**
 * Renders markdown content with proper styling for chat messages
 * Supports: bold, italic, lists, links, code blocks, etc.
 */
export function MarkdownMessage({ content, isUser = false }: MarkdownMessageProps) {
  const processedContent = preprocessMarkdown(content);
  
  return (
    <div className={cn(
      "text-sm leading-relaxed markdown-content",
      isUser ? "text-white" : "text-gray-900 dark:text-gray-100"
    )}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
        // Paragraphs
        p: ({ children }) => (
          <p className="mb-2 last:mb-0">{children}</p>
        ),
        // Bold text
        strong: ({ children }) => (
          <strong className={cn(
            "font-semibold",
            isUser ? "text-white" : "text-gray-900 dark:text-white"
          )}>
            {children}
          </strong>
        ),
        // Italic text
        em: ({ children }) => (
          <em className="italic">{children}</em>
        ),
        // Unordered lists
        ul: ({ children }) => (
          <ul className="list-disc list-outside ml-4 space-y-2 my-3">
            {children}
          </ul>
        ),
        // Ordered lists
        ol: ({ children }) => (
          <ol className="list-decimal list-outside ml-4 space-y-2 my-3">
            {children}
          </ol>
        ),
        // List items
        li: ({ children }) => (
          <li className="ml-1 pl-1">{children}</li>
        ),
        // Links
        a: ({ href, children }) => (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "underline hover:opacity-80 transition-opacity inline-flex items-center gap-1",
              isUser ? "text-white" : "text-blue-600 dark:text-blue-400"
            )}
            title={href} // Show full URL on hover
          >
            {children}
            {/* Optional: Add an external link icon */}
            <svg 
              className="w-3 h-3 inline-block opacity-70" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" 
              />
            </svg>
          </a>
        ),
        // Inline code
        code: ({ children, className }) => {
          // Check if it's a code block (has language class)
          const isCodeBlock = className?.startsWith('language-');
          
          if (isCodeBlock) {
            return (
              <code className={cn(
                "block bg-gray-900 text-gray-100 p-3 rounded-lg my-2 overflow-x-auto text-xs font-mono",
                className
              )}>
                {children}
              </code>
            );
          }
          
          // Inline code
          return (
            <code className={cn(
              "px-1.5 py-0.5 rounded text-xs font-mono",
              isUser 
                ? "bg-white/20 text-white" 
                : "bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            )}>
              {children}
            </code>
          );
        },
        // Code blocks
        pre: ({ children }) => (
          <pre className="bg-gray-900 text-gray-100 p-3 rounded-lg my-2 overflow-x-auto">
            {children}
          </pre>
        ),
        // Headings
        h1: ({ children }) => (
          <h1 className="text-lg font-bold mb-2 mt-3">{children}</h1>
        ),
        h2: ({ children }) => (
          <h2 className="text-base font-bold mb-2 mt-3">{children}</h2>
        ),
        h3: ({ children }) => (
          <h3 className="text-sm font-semibold mb-2 mt-2">{children}</h3>
        ),
        // Blockquotes
        blockquote: ({ children }) => (
          <blockquote className={cn(
            "border-l-4 pl-3 my-2 italic",
            isUser 
              ? "border-white/50" 
              : "border-gray-300 dark:border-gray-600"
          )}>
            {children}
          </blockquote>
        ),
        // Horizontal rule
        hr: () => (
          <hr className={cn(
            "my-3 border-t",
            isUser 
              ? "border-white/30" 
              : "border-gray-300 dark:border-gray-600"
          )} />
        ),
      }}
    >
      {processedContent}
    </ReactMarkdown>
    </div>
  );
}
