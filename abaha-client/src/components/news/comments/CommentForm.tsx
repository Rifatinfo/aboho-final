import React, { useId, useState } from 'react';

const MAX = 500;

type CommentFormProps = {
  onSubmit: (name: string, text: string) => void;
  onCancel?: () => void;
  submitLabel?: string;
  placeholder?: string;
  autoFocus?: boolean;
};

export function CommentForm({
  onSubmit,
  onCancel,
  submitLabel = 'মন্তব্য করুন',
  placeholder = 'আপনার মন্তব্য লিখুন...',
  autoFocus = false,
}: CommentFormProps) {
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const uid = useId();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('অনুগ্রহ করে আপনার নাম লিখুন।');
    if (text.trim().length < 2) return setError('মন্তব্য খালি রাখা যাবে না।');
    onSubmit(name.trim(), text.trim());
    setText('');
    setError('');
  };

  return (
    <form onSubmit={submit} noValidate className="border border-line bg-white">
      <label className="sr-only" htmlFor={`${uid}-text`}>মন্তব্য</label>
      <textarea
        id={`${uid}-text`}
        value={text}
        autoFocus={autoFocus}
        maxLength={MAX}
        rows={onCancel ? 2 : 3}
        onChange={(e) => {
          setText(e.target.value);
          setError('');
        }}
        placeholder={placeholder}
        className="block w-full resize-none px-4 py-3 text-[15px] leading-relaxed text-ink outline-none placeholder:text-ink-faint"
      />
      <div className="flex flex-col gap-3 border-t border-line bg-canvas px-3 py-2.5 sm:flex-row sm:items-center">
        <label className="sr-only" htmlFor={`${uid}-name`}>নাম</label>
        <input
          id={`${uid}-name`}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
          placeholder="আপনার নাম"
          className="h-9 w-full border border-line bg-white px-3 text-sm text-ink outline-none placeholder:text-ink-faint focus:border-brand sm:w-48"
        />
        <span className="text-xs text-ink-faint sm:ml-auto">
          {text.length}/{MAX}
        </span>
        <div className="flex gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="h-9 px-3 text-sm text-ink-muted transition-colors duration-150 hover:text-ink"
            >
              বাতিল
            </button>
          )}
          <button
            type="submit"
            className="h-9 whitespace-nowrap bg-brand px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-dark"
          >
            {submitLabel}
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="border-t border-line px-4 py-2 text-xs text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
