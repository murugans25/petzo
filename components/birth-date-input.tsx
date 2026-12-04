'use client';

import {useId, useState} from 'react';
import {CalendarDays, Keyboard} from 'lucide-react';
import {manualBirthDate} from '../lib/discovery';
import DatePicker from './date-picker';

export default function BirthDateInput({value, onChange, error}: {value: string; onChange: (value: string) => void; error?: string}) {
  const id = useId();
  const [manual, setManual] = useState(false);
  const [typed, setTyped] = useState('');

  return (
    <div className="birth-date-field">
      <div className="birth-date-heading">
        <label htmlFor={id}>Date of birth</label>
        <div>
          <button type="button" className={manual ? '' : 'chosen'} aria-pressed={!manual} onClick={() => setManual(false)}><CalendarDays size={13}/> Select date</button>
          <button type="button" className={manual ? 'chosen' : ''} aria-pressed={manual} onClick={() => {
            if (manual) return;
            setTyped(value.split('-').reverse().join('/'));
            setManual(true);
          }}><Keyboard size={13}/> Type date</button>
        </div>
      </div>
      {manual ? (
        <input id={id} type="text" inputMode="numeric" placeholder="DD/MM/YYYY" value={typed}
          onChange={event => {setTyped(event.target.value); onChange(manualBirthDate(event.target.value));}} aria-invalid={!!error}/>
      ) : (
        <DatePicker id={id} value={value} onChange={onChange} invalid={!!error}/>
      )}
      <small>Age fills automatically from the date of birth.</small>
      {error && <small className="field-error" role="alert">{error}</small>}
    </div>
  );
}
