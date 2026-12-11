import { Fragment, type ReactNode } from 'react';

interface HighlightFragmentProps {
  text: string;
  className?: string;
}

const MARK_REGEX = /<mark>([\s\S]*?)<\/mark>/gi;

/**
 * Renderiza de forma 100 % segura contra XSS los fragmentos `ts_headline`
 * devueltos por PostgreSQL: únicamente convierte `<mark>...</mark>` en nodos
 * React `<mark>`, tratando cualquier otro contenido como texto plano escapado.
 */
export function HighlightFragment({ text, className = '' }: HighlightFragmentProps) {
  if (!text) {
    return null;
  }

  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let matchIndex = 0;

  MARK_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null = MARK_REGEX.exec(text);

  while (match !== null) {
    const start = match.index;
    const fullMatch = match[0];
    const highlightedText = match[1] ?? '';

    if (start > lastIndex) {
      nodes.push(
        <Fragment key={`t-${matchIndex}`}>{text.slice(lastIndex, start)}</Fragment>,
      );
    }

    nodes.push(
      <mark
        key={`m-${matchIndex}`}
        className="bg-amber-200/80 text-slate-900 rounded px-0.5 font-medium"
      >
        {highlightedText}
      </mark>,
    );

    lastIndex = start + fullMatch.length;
    matchIndex += 1;
    match = MARK_REGEX.exec(text);
  }

  if (lastIndex < text.length) {
    nodes.push(<Fragment key={`t-end`}>{text.slice(lastIndex)}</Fragment>);
  }

  return <span className={className}>{nodes}</span>;
}
