import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRightIcon, CheckIcon, LoaderIcon } from 'lucide-react';

type Status = 'idle' | 'loading' | 'success' | 'error';

export function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setStatus('error');
      return;
    }
    setStatus('loading');
    window.setTimeout(() => {
      setStatus('success');
      setEmail('');
    }, 800);
  };

  return (
    <form onSubmit={onSubmit} noValidate className="w-full max-w-md">
      <label htmlFor="newsletter-email" className="sr-only">
        ইমেইল ঠিকানা
      </label>
      <div
        className={`flex overflow-hidden rounded-md border bg-white transition-colors duration-150 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 ${
          status === 'error' ? 'border-red-500' : 'border-brand/30'
        }`}
      >
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status !== 'idle' && status !== 'loading') setStatus('idle');
          }}
          placeholder="আপনার ইমেইল ঠিকানা"
          aria-invalid={status === 'error'}
          aria-describedby="newsletter-status"
          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-[15px] text-ink placeholder:text-ink-muted focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          aria-label="সাবস্ক্রাইব করুন"
          className="flex w-14 shrink-0 items-center justify-center bg-brand text-white transition-colors duration-150 hover:bg-brand-dark disabled:opacity-80"
        >
          {status === 'loading' ? (
            <LoaderIcon className="h-5 w-5 animate-spin" />
          ) : status === 'success' ? (
            <CheckIcon className="h-5 w-5" />
          ) : (
            <ArrowRightIcon className="h-5 w-5" />
          )}
        </button>
      </div>
      <div id="newsletter-status" aria-live="polite" className="min-h-[24px] pt-2">
        <AnimatePresence mode="wait">
          {status === 'error' && (
            <motion.p
              key="error"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="text-sm text-red-600"
            >
              সঠিক ইমেইল ঠিকানা লিখুন।
            </motion.p>
          )}
          {status === 'success' && (
            <motion.p
              key="success"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="text-sm font-medium text-brand"
            >
              ধন্যবাদ! আপনার ইমেইলে নিশ্চিতকরণ বার্তা পাঠানো হয়েছে।
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}

