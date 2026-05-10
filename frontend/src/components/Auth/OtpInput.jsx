import { useRef, useEffect, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * 6-digit code input — auto-focus next, paste support, backspace navigation.
 * Calls onChange(value) with the current string, and onComplete(value) when 6 chars filled.
 */
export default function OtpInput({ value = '', onChange, onComplete, length = 6, disabled = false, autoFocus = true }) {
  const refs = useRef([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  function handleChange(idx, raw) {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const arr = value.padEnd(length, ' ').split('');
    if (digit) {
      arr[idx] = digit;
      const next = arr.join('').replace(/ /g, '');
      onChange(next);
      if (idx < length - 1) refs.current[idx + 1]?.focus();
      if (next.length === length) onComplete?.(next);
    } else {
      arr[idx] = ' ';
      onChange(arr.join('').trimEnd());
    }
  }

  function handleKeyDown(idx, e) {
    if (e.key === 'Backspace' && !value[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
      const arr = value.split('');
      arr[idx - 1] = '';
      onChange(arr.join('').trimEnd());
      e.preventDefault();
    }
    if (e.key === 'ArrowLeft' && idx > 0) refs.current[idx - 1]?.focus();
    if (e.key === 'ArrowRight' && idx < length - 1) refs.current[idx + 1]?.focus();
  }

  function handlePaste(e) {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    const focusIdx = Math.min(pasted.length, length - 1);
    refs.current[focusIdx]?.focus();
    if (pasted.length === length) onComplete?.(pasted);
  }

  return (
    <div className="flex justify-center gap-2 sm:gap-3">
      {Array.from({ length }, (_, i) => (
        <motion.input
          key={i}
          ref={el => (refs.current[i] = el)}
          type="text" inputMode="numeric" pattern="[0-9]*" maxLength={1}
          value={value[i] || ''}
          onChange={e => handleChange(i, e.target.value)}
          onKeyDown={e => handleKeyDown(i, e)}
          onFocus={() => setActive(i)}
          onPaste={i === 0 ? handlePaste : undefined}
          disabled={disabled}
          aria-label={`Chiffre ${i + 1}`}
          className={`w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl sm:text-3xl font-mono font-semibold rounded-xl
            bg-white/[0.04] text-white border-2 outline-none transition-all duration-200
            ${active === i ? 'border-accent-500/60 shadow-[0_0_0_4px_rgba(99,102,255,0.12)]' : 'border-white/[0.08]'}
            ${value[i] ? 'bg-white/[0.06]' : ''}`}
          whileFocus={{ scale: 1.05 }}
        />
      ))}
    </div>
  );
}
