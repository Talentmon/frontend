import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useClosing } from 'components/ui/closing';
import { I } from './icons';

/** A round swatch: the colour's soft fill and thin ring, as the icon's circle on the CV. */
const Swatch = ({ color, selected }) => (
  <span className="color-swatch" style={{ background: color.bg, boxShadow: `inset 0 0 0 1px ${color.ring}`, color: color.ink }}>
    {selected && <I name="check" strokeWidth={3} />}
  </span>
);

/**
 * An interest's colour (user, 2026-12-16): a dropdown like IconPicker's, the colours as
 * filled circles. Portaled the same way, so `.sec` cards' `overflow: hidden` can't clip it.
 * `options` are INTEREST_COLORS ({ key, label, bg, ring, ink }); an empty value is the first
 * (gold). Stores the colour's key on the entry.
 */
const ColorPicker = ({ value, onChange, options = [], ariaLabel = 'Choose color' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [rect, setRect] = useState(null);
  const wrapRef = useRef(null);
  const listRef = useRef(null);
  const list = useClosing(listRef);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleOutsideClick = (e) => {
      if (wrapRef.current?.contains(e.target)) return;
      if (listRef.current?.contains(e.target)) return;
      setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const updateRect = () => setRect(wrapRef.current?.getBoundingClientRect() ?? null);
    updateRect();
    window.addEventListener('scroll', updateRect, true);
    window.addEventListener('resize', updateRect);
    return () => {
      window.removeEventListener('scroll', updateRect, true);
      window.removeEventListener('resize', updateRect);
    };
  }, [isOpen]);

  const current = options.find((c) => c.key === value) || options[0];

  const commit = (key) => {
    onChange(key);
    setIsOpen(false);
  };

  return (
    <div className="icon-picker" ref={wrapRef}>
      <button
        type="button"
        className="icon-picker-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((o) => !o)}
      >
        {current && (
          <>
            <Swatch color={current} />
            <span className="color-picker-label">{current.label}</span>
          </>
        )}
        <I name="chev" className="icon-picker-chev" />
      </button>
      {isOpen &&
        rect &&
        createPortal(
          <div
            className="icon-picker-grid color-picker-grid"
            role="listbox"
            ref={list}
            style={{ position: 'fixed', top: rect.bottom + 4, left: rect.left, minWidth: rect.width }}
          >
            <div className="color-picker-swatches">
              {options.map((c) => {
                const selected = c.key === current?.key;
                return (
                  <button
                    type="button"
                    key={c.key}
                    role="option"
                    aria-selected={selected}
                    aria-label={c.label}
                    title={c.label}
                    className={`icon-picker-opt${selected ? ' selected' : ''}`}
                    onClick={() => commit(c.key)}
                  >
                    <Swatch color={c} selected={selected} />
                  </button>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default ColorPicker;
