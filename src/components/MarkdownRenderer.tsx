import React, {useState} from 'react';
import {Check, Copy} from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  fontSize: number;
  onToggleTask?: (lineIndex: number) => void;
}

type BlockNode =
  | {type: 'heading'; level: number; text: string}
  | {type: 'paragraph'; text: string}
  | {type: 'code'; lang: string; code: string}
  | {type: 'blockquote'; lines: string[]}
  | {type: 'hr'}
  | {
      type: 'list';
      ordered: boolean;
      items: {text: string; checked?: boolean; lineIndex: number}[];
    }
  | {type: 'table'; headers: string[]; alignments: ('left' | 'center' | 'right')[]; rows: string[][]};

function isSafeUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('#')
  );
}

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let remaining = text;
  let keyIdx = 0;

  // Tokenize inline markdown: code, links, bold+italic, bold, italic, strikethrough
  const pattern =
    /(`[^`]+`|\[[^\]]+\]\([^)]+\)|\*\*\*[^*]+\*\*\*|\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_|~~[^~]+~~)/;

  while (remaining.length > 0) {
    const match = pattern.exec(remaining);
    if (!match) {
      nodes.push(remaining);
      break;
    }

    if (match.index > 0) {
      nodes.push(remaining.slice(0, match.index));
    }

    const token = match[0];
    const k = `inl-${keyIdx++}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={k}
          className="rounded-[7px] px-1.5 py-0.5 text-[0.88em] font-medium"
          style={{
            backgroundColor: 'var(--md-sys-color-surface-container-high)',
            color: 'var(--md-sys-color-primary)',
          }}
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeUrl(linkMatch[2])) {
        nodes.push(
          <a
            key={k}
            href={linkMatch[2]}
            target={linkMatch[2].startsWith('#') ? undefined : '_blank'}
            rel="noopener noreferrer"
            className="underline decoration-1 underline-offset-4 transition-opacity hover:opacity-75"
            style={{color: 'var(--md-sys-color-primary)'}}
          >
            {renderInline(linkMatch[1])}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith('***') && token.endsWith('***')) {
      nodes.push(
        <strong key={k} className="font-bold italic">
          {renderInline(token.slice(3, -3))}
        </strong>,
      );
    } else if (
      (token.startsWith('**') && token.endsWith('**')) ||
      (token.startsWith('__') && token.endsWith('__'))
    ) {
      nodes.push(
        <strong key={k} className="font-bold">
          {renderInline(token.slice(2, -2))}
        </strong>,
      );
    } else if (
      (token.startsWith('*') && token.endsWith('*')) ||
      (token.startsWith('_') && token.endsWith('_'))
    ) {
      nodes.push(
        <em key={k} className="italic">
          {renderInline(token.slice(1, -1))}
        </em>,
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      nodes.push(
        <del key={k} className="line-through opacity-70">
          {renderInline(token.slice(2, -2))}
        </del>,
      );
    } else {
      nodes.push(token);
    }

    remaining = remaining.slice(match.index + token.length);
  }

  return nodes;
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim();
  const stripped = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return stripped.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = parseTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function parseMarkdown(source: string): BlockNode[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: BlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    const fenceMatch = /^```(\S*)\s*$/.exec(trimmed);
    if (fenceMatch) {
      const lang = fenceMatch[1] || 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({type: 'code', lang, code: codeLines.join('\n')});
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({type: 'hr'});
      i++;
      continue;
    }

    // Heading
    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2],
      });
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({type: 'blockquote', lines: quoteLines});
      continue;
    }

    // Table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      const sepCells = parseTableRow(lines[i + 1]);
      const alignments = sepCells.map((c) => {
        if (c.startsWith(':') && c.endsWith(':')) return 'center';
        if (c.endsWith(':')) return 'right';
        return 'left';
      });
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push({type: 'table', headers, alignments, rows});
      continue;
    }

    // Unordered / Task list
    const ulRegex = /^[-*+]\s+(.*)$/;
    const olRegex = /^\d+\.\s+(.*)$/;
    if (ulRegex.test(trimmed) || olRegex.test(trimmed)) {
      const ordered = olRegex.test(trimmed);
      const items: {text: string; checked?: boolean; lineIndex: number}[] = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        const match = ordered ? olRegex.exec(cur) : ulRegex.exec(cur);
        if (!match) break;
        const body = match[1];
        const taskMatch = /^\[( |x|X)\]\s+(.*)$/.exec(body);
        if (taskMatch) {
          items.push({
            checked: taskMatch[1].toLowerCase() === 'x',
            text: taskMatch[2],
            lineIndex: i,
          });
        } else {
          items.push({text: body, lineIndex: i});
        }
        i++;
      }
      blocks.push({type: 'list', ordered, items});
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith('#') ||
        cur.startsWith('```') ||
        cur.startsWith('>') ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(cur) ||
        ulRegex.test(cur) ||
        olRegex.test(cur)
      ) {
        break;
      }
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push({type: 'paragraph', text: paraLines.join(' ')});
  }

  return blocks;
}

function CodeBlock({lang, code}: {lang: string; code: string}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard restricted
    }
  };

  return (
    <div
      className="my-4 overflow-hidden rounded-[18px]"
      style={{
        backgroundColor: 'var(--md-sys-color-surface-container)',
        boxShadow: 'inset 0 0 0 1px var(--md-sys-color-outline-variant)',
      }}
    >
      <div
        className="flex items-center justify-between px-4 py-2 text-[11px]"
        style={{
          backgroundColor: 'var(--md-sys-color-surface-container-high)',
          color: 'var(--md-sys-color-on-surface-variant)',
        }}
      >
        <span className="font-medium">{lang}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-[8px] px-2 py-1 text-[11px] font-medium transition-colors hover:opacity-85"
          style={{
            backgroundColor: copied
              ? 'var(--md-sys-color-secondary-container)'
              : 'var(--md-sys-color-surface-container)',
            color: copied
              ? 'var(--md-sys-color-on-secondary-container)'
              : 'var(--md-sys-color-on-surface-variant)',
          }}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? 'Скопировано' : 'Копировать'}</span>
        </button>
      </div>
      <pre
        className="m3-scroll overflow-x-auto p-4 text-[0.9em] leading-relaxed"
        style={{color: 'var(--md-sys-color-on-surface)'}}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function MarkdownRenderer({
  content,
  fontSize,
  onToggleTask,
}: MarkdownRendererProps) {
  const blocks = parseMarkdown(content);

  if (!content.trim()) {
    return (
      <div
        className="flex h-full min-h-[260px] items-center justify-center text-center text-xs"
        style={{color: 'var(--md-sys-color-on-surface-variant)'}}
      >
        Начните ввод Markdown слева, чтобы увидеть предпросмотр.
      </div>
    );
  }

  return (
    <article
      className="mx-auto max-w-[72ch] leading-relaxed"
      style={{
        fontSize: `${fontSize}px`,
        color: 'var(--md-sys-color-on-surface)',
      }}
    >
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'heading': {
            const sizeClass =
              block.level === 1
                ? 'mt-2 mb-4 text-[1.7em] font-bold tracking-tight'
                : block.level === 2
                  ? 'mt-7 mb-3 text-[1.35em] font-bold tracking-tight'
                  : block.level === 3
                    ? 'mt-5 mb-2 text-[1.15em] font-semibold'
                    : 'mt-4 mb-2 text-[1.02em] font-semibold';
            const Tag = `h${Math.min(block.level, 6)}` as
              | 'h1'
              | 'h2'
              | 'h3'
              | 'h4'
              | 'h5'
              | 'h6';
            return (
              <Tag key={idx} className={`${sizeClass} text-balance`}>
                {renderInline(block.text)}
              </Tag>
            );
          }

          case 'paragraph':
            return (
              <p
                key={idx}
                className="my-3 leading-[1.7]"
                style={{color: 'var(--md-sys-color-on-surface)'}}
              >
                {renderInline(block.text)}
              </p>
            );

          case 'code':
            return <CodeBlock key={idx} lang={block.lang} code={block.code} />;

          case 'blockquote':
            return (
              <blockquote
                key={idx}
                className="my-4 rounded-[16px] px-4 py-3 text-[0.95em] leading-relaxed"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container)',
                  color: 'var(--md-sys-color-on-surface-variant)',
                  boxShadow: 'inset 0 0 0 1px var(--md-sys-color-outline-variant)',
                }}
              >
                {block.lines.map((l, lIdx) => (
                  <p key={lIdx} className={lIdx > 0 ? 'mt-1.5' : undefined}>
                    {renderInline(l)}
                  </p>
                ))}
              </blockquote>
            );

          case 'hr':
            return (
              <hr
                key={idx}
                className="my-6 border-0"
                style={{
                  height: 1,
                  backgroundColor: 'var(--md-sys-color-outline-variant)',
                }}
              />
            );

          case 'list': {
            const ListTag = block.ordered ? 'ol' : 'ul';
            return (
              <ListTag
                key={idx}
                className={`my-3 space-y-1.5 ${
                  block.ordered ? 'list-decimal pl-6' : 'pl-1'
                }`}
              >
                {block.items.map((item, itemIdx) => {
                  if (item.checked !== undefined) {
                    return (
                      <li key={itemIdx} className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => onToggleTask?.(item.lineIndex)}
                          aria-label={
                            item.checked ? 'Снять отметку' : 'Отметить задачу'
                          }
                          className="mt-1 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[6px] transition-colors"
                          style={{
                            backgroundColor: item.checked
                              ? 'var(--md-sys-color-primary)'
                              : 'transparent',
                            color: item.checked
                              ? 'var(--md-sys-color-on-primary)'
                              : 'transparent',
                            boxShadow: item.checked
                              ? 'none'
                              : 'inset 0 0 0 1.5px var(--md-sys-color-outline)',
                          }}
                        >
                          {item.checked && <Check className="h-3 w-3 stroke-[3]" />}
                        </button>
                        <span
                          className={
                            item.checked ? 'line-through opacity-65' : undefined
                          }
                        >
                          {renderInline(item.text)}
                        </span>
                      </li>
                    );
                  }
                  return (
                    <li
                      key={itemIdx}
                      className={
                        block.ordered
                          ? 'leading-[1.65]'
                          : 'flex items-start gap-2.5 leading-[1.65]'
                      }
                    >
                      {!block.ordered && (
                        <span
                          aria-hidden="true"
                          className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{backgroundColor: 'var(--md-sys-color-primary)'}}
                        />
                      )}
                      <span>{renderInline(item.text)}</span>
                    </li>
                  );
                })}
              </ListTag>
            );
          }

          case 'table':
            return (
              <div
                key={idx}
                className="my-4 overflow-x-auto rounded-[16px]"
                style={{
                  backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                  boxShadow: 'inset 0 0 0 1px var(--md-sys-color-outline-variant)',
                }}
              >
                <table className="w-full border-collapse text-left text-[0.9em] tabular-nums">
                  <thead>
                    <tr
                      style={{
                        backgroundColor: 'var(--md-sys-color-surface-container)',
                      }}
                    >
                      {block.headers.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          className="px-3.5 py-2.5 font-semibold"
                          style={{
                            textAlign: block.alignments[hIdx] ?? 'left',
                            borderBottom:
                              '1px solid var(--md-sys-color-outline-variant)',
                          }}
                        >
                          {renderInline(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {block.headers.map((_, cIdx) => (
                          <td
                            key={cIdx}
                            className="px-3.5 py-2"
                            style={{
                              textAlign: block.alignments[cIdx] ?? 'left',
                              borderTop:
                                rIdx > 0
                                  ? '1px solid var(--md-sys-color-outline-variant)'
                                  : undefined,
                            }}
                          >
                            {renderInline(row[cIdx] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </article>
  );
}
