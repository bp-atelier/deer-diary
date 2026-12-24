import { useEffect, useRef } from 'react';
import type { EntryFormat } from '@/core';

export interface EntryEditorProps {
  value: string;
  format: EntryFormat;
  onChange: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  ariaLabel?: string;
}

/**
 * Adapter component for editing diary entry body content.
 *
 * Kept intentionally decoupled from `<textarea>` callers so Deer Diary Plus
 * can swap in a rich-text or block editor based on `format` ('rich' | 'doc')
 * without modifying EditorView or storage contracts.
 */
export function EntryEditor({
  value,
  format,
  onChange,
  placeholder = 'Write whatever is quietly on your mind…',
  autoFocus = true,
  ariaLabel = 'Diary entry text',
}: EntryEditorProps) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (autoFocus && ref.current) {
      ref.current.focus({ preventScroll: true });
    }
  }, [autoFocus]);

  // Reserved branch for future formats in Deer Diary Plus
  void format;

  return (
    <textarea
      ref={ref}
      className="canvas-body-input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      spellCheck
    />
  );
}
