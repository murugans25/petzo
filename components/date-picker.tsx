'use client';

import {useId, useLayoutEffect, useRef, useState} from 'react';
import {CalendarDays, X} from 'lucide-react';
import {parseBirthDate} from '../lib/discovery';
import '../app/date-picker.css';

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const rowHeight = 44;

type DateParts = {year: number; month: number; day: number};
type WheelOption = {value: number; label: string};

function dateParts(value: string): DateParts {
  const [year, month, day] = value.split('-').map(Number);
  return {year, month, day};
}

function formatDate({year, month, day}: DateParts) {
  return [String(year).padStart(4, '0'), String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
}

function displayDate(value: string) {
  return value.split('-').reverse().join('/');
}

function DateWheel({label, options, value, onChange}: {
  label: string;
  options: WheelOption[];
  value: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const wheel = useRef<HTMLDivElement>(null);
  const index = options.findIndex(option => option.value === value);

  useLayoutEffect(() => {
    const element = wheel.current;
    if (element && Math.round(element.scrollTop / rowHeight) !== index) {
      element.scrollTop = index * rowHeight;
    }
  }, [index]);

  function select(index: number) {
    const option = options[Math.min(options.length - 1, Math.max(0, index))];
    onChange(option.value);
  }

  return (
    <div
      ref={wheel}
      className="date-picker-wheel"
      role="listbox"
      aria-label={label}
      aria-activedescendant={`${id}-${value}`}
      tabIndex={0}
      onScroll={event => {
        const next = Math.round(event.currentTarget.scrollTop / rowHeight);
        if (next !== index) select(next);
      }}
      onKeyDown={event => {
        const targets: Record<string, number> = {
          ArrowUp: index - 1, ArrowDown: index + 1,
          PageUp: index - 5, PageDown: index + 5,
          Home: 0, End: options.length - 1,
        };
        if (!Object.hasOwn(targets, event.key)) return;
        event.preventDefault();
        select(targets[event.key]);
      }}
    >
      {options.map(option => (
        <div
          id={`${id}-${option.value}`}
          key={option.value}
          role="option"
          aria-selected={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </div>
      ))}
    </div>
  );
}

export default function DatePicker({id, value, onChange, invalid, clearable}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  clearable?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [draft, setDraft] = useState<DateParts | null>(null);
  const today = dateParts(new Date().toISOString().slice(0, 10));
  const maxMonth = draft?.year === today.year ? today.month : 12;
  const minYear = parseBirthDate(value) ? Math.min(1900, dateParts(value).year) : 1900;

  function dayLimit(year: number, month: number) {
    return year === today.year && month === today.month ? today.day : new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  function update(parts: DateParts) {
    const month = Math.min(parts.month, parts.year === today.year ? today.month : 12);
    setDraft({...parts, month, day: Math.min(parts.day, dayLimit(parts.year, month))});
  }

  function open() {
    const iso = formatDate(today);
    setDraft(dateParts(parseBirthDate(value) && value <= iso ? value : iso));
    dialog.current?.showModal();
  }

  return (
    <>
      <button ref={trigger} className="date-picker-trigger" id={id} type="button" aria-haspopup="dialog" aria-invalid={invalid} onClick={open}>
        <span>{value ? displayDate(value) : 'Select date'}</span>
        <CalendarDays size={19} aria-hidden="true"/>
      </button>
      <dialog
        ref={dialog}
        className="date-picker-sheet"
        aria-labelledby={titleId}
        onClose={() => {setDraft(null); trigger.current?.focus();}}
        onKeyDown={event => {if (event.key === 'Escape') event.stopPropagation();}}
        onClick={event => {
          event.stopPropagation();
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        {draft && (
          <div className="date-picker-content">
            <button className="date-picker-close" type="button" aria-label="Close date picker" autoFocus onClick={() => dialog.current?.close()}><X size={21}/></button>
            <h2 id={titleId}>Select date</h2>
            <output className="date-picker-preview">{displayDate(formatDate(draft))}</output>
            <div className="date-picker-wheels">
              <DateWheel label="Month" options={months.slice(0, maxMonth).map((label, index) => ({value: index + 1, label}))} value={draft.month} onChange={month => update({...draft, month})}/>
              <DateWheel label="Day" options={Array.from({length: dayLimit(draft.year, draft.month)}, (_, i) => ({value: i + 1, label: String(i + 1)}))} value={draft.day} onChange={day => update({...draft, day})}/>
              <DateWheel label="Year" options={Array.from({length: today.year - minYear + 1}, (_, i) => ({value: minYear + i, label: String(minYear + i)}))} value={draft.year} onChange={year => update({...draft, year})}/>
            </div>
            <div className="date-picker-actions">
              <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
              {clearable && value && <button type="button" onClick={() => {onChange(''); dialog.current?.close();}}>Clear</button>}
              <button className="date-picker-confirm" type="button" onClick={() => {onChange(formatDate(draft)); dialog.current?.close();}}>Continue</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
