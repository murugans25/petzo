'use client';

import {useEffect, useRef, useState} from 'react';
import {z} from 'zod';
import {ArrowLeft, ArrowRight, Cat, Check, Dog, Download, MapPin, PawPrint, ShieldCheck, X} from 'lucide-react';
import BirthDateInput from './birth-date-input';
import IntakePhotos, {type IntakePhoto} from './intake-photos';
import CityAutocomplete from './city-autocomplete';
import AreaMultiSelect from './area-multi-select';
import BreedChoice from './breed-choice';
import {ageFromBirthDate, ageText} from '../lib/discovery';
import {uploadToPetzoStorage} from '../lib/browser/upload-to-storage';
import '../app/pet-registration.css';

const steps = ['About your pet', 'Photo & city', 'Review & submit'];
const initial = {
  type: 'Dog', name: '', breed: '', gender: '', ageMode: 'dob', dob: '',
  ageYears: '', ageMonths: '0', city: '', description: '', owner: '', email: '', ownerPhone: '',
  vaccination: 'Ask my veterinarian', health: '', shareContactEmail: false, consent: false, confirmation: false,
};

export default function PetIntake({close}: {close: () => void}) {
  const [data, setData] = useState(initial);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [areas, setAreas] = useState<string[]>([]);
  const [photos, setPhotos] = useState<IntakePhoto[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<number | null>(null);
  const [submissionError, setSubmissionError] = useState('');
  const photoRef = useRef(photos);
  const uploadedPhotos = useRef(new Map<string, string>());
  const content = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  photoRef.current = photos;

  useEffect(() => () => photoRef.current.forEach(photo => URL.revokeObjectURL(photo.url)), []);
  useEffect(() => {
    content.current?.scrollTo(0, 0);
    heading.current?.focus({preventScroll: true});
  }, [step, submitted]);

  function update<K extends keyof typeof initial>(key: K, value: (typeof initial)[K]) {
    setData(current => ({...current, [key]: value}));
    setErrors(current => ({...current, [key]: ''}));
  }

  const age = data.ageMode === 'dob' ? ageFromBirthDate(data.dob) : {
    years: Number(data.ageYears), months: Number(data.ageMonths),
  };
  const totalMonths = age ? age.years * 12 + age.months : 0;
  const displayedAge = age && totalMonths > 0 ? ageText(age.years, age.months) : '';
  const photoTitles = () => photos.map((photo, index) => photo.title.trim() || `${data.name.trim()} photo ${index + 1}`);

  function validate() {
    const next: Record<string, string> = {};
    if (step === 0) {
      if (data.name.trim().length < 2) next.name = 'Enter your pet’s name.';
      if (data.breed.trim().length < 2 || data.breed.trim().length > 100) next.breed = 'Choose a breed or enter a name between 2 and 100 characters.';
      if (!data.gender) next.gender = 'Select male or female.';
      if (!age || !Number.isInteger(age.years) || !Number.isInteger(age.months) ||
        age.years < 0 || age.months < 0 || age.months > 11 || totalMonths < 1 || totalMonths > 480) {
        next[data.ageMode] = 'Enter a birth date or age between 1 month and 40 years.';
      }
    }
    if (step === 1) {
      if (!photos.length) next.photos = 'Add one photo to continue.';
      if (data.city.trim().length < 2 || data.city.trim().length > 100) next.city = 'Enter a city name between 2 and 100 characters.';
    }
    if (step === 2) {
      if (data.owner.trim().length < 2) next.owner = 'Enter your name.';
      if (!z.string().email().safeParse(data.email.trim()).success) next.email = 'Enter a valid email address.';
      if (!/^(?=(?:\D*\d){7,})[+\d(). -]{7,30}$/.test(data.ownerPhone.trim())) next.ownerPhone = 'Enter a valid phone number.';
      if (!data.confirmation || !data.consent) next.consent = 'Please confirm both statements before submitting.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goTo(next: number) {
    setErrors({});
    setSubmissionError('');
    setStep(next);
  }

  async function submit() {
    if (submitting || submitted !== null) return;
    setSubmitting(true);
    setSubmissionError('');
    try {
      const uploads = await Promise.allSettled(photos.map(async photo => {
        const existing = uploadedPhotos.current.get(photo.id);
        if (existing) return existing;
        const image = await uploadToPetzoStorage(photo.file, 'pet-image');
        if (typeof image !== 'string') throw Error('The photo could not be uploaded.');
        uploadedPhotos.current.set(photo.id, image);
        return image;
      }));
      const images = uploads.map(upload => {
        if (upload.status === 'rejected') throw upload.reason;
        return upload.value;
      });
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          details: {...data, areas, email: data.email.trim(), photoTitles: photoTitles()},
          images,
          ownerToken: localStorage.getItem('petzo-breeder-token') || undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Submission failed.');
      setSubmitted(result.id);
      window.dispatchEvent(new Event('petzo-discovery-updated'));
      window.dispatchEvent(new Event('petzo-catalog-updated'));
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : 'Unable to submit. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function downloadDraft() {
    const titles = photoTitles();
    const draft = {status: 'local-draft-not-published', ...data, areas, photos: photos.map((photo, index) => ({file: photo.name, title: titles[index]}))};
    const url = URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], {type: 'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'petzo-pet-draft.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  function field(key: 'name' | 'owner' | 'email' | 'ownerPhone', label: string, placeholder: string, maxLength: number) {
    return (
      <label className="intake-field">
        {label}
        <input type={key === 'email' ? 'email' : key === 'ownerPhone' ? 'tel' : 'text'} name={key} value={data[key]} placeholder={placeholder}
          autoComplete={key === 'email' ? 'email' : key === 'owner' ? 'name' : key === 'ownerPhone' ? 'tel' : undefined}
          maxLength={maxLength} aria-invalid={!!errors[key]} onChange={event => update(key, event.target.value)}/>
        {errors[key] && <small role="alert">{errors[key]}</small>}
      </label>
    );
  }

  return (
    <div className="overlay registration-overlay">
      <section className="registration-modal" role="dialog" aria-modal="true" aria-label="Create your pet profile">
        <div className="registration-header">
          <div className="registration-brand"><PawPrint size={19} aria-hidden="true"/> Breed registration</div>
          <button className="registration-close" type="button" disabled={submitting} aria-label="Close profile form" onClick={close}><X size={21}/></button>
          {submitted === null && (
            <ol className="registration-steps" aria-label="Registration progress">
              {steps.map((label, index) => (
                <li key={label} aria-current={index === step ? 'step' : undefined} data-complete={index < step}>
                  <span>{index < step ? <Check size={15} aria-label="Completed"/> : index + 1}</span>
                  {label}
                </li>
              ))}
            </ol>
          )}
        </div>
        {submitted !== null ? (
          <div className="registration-success">
            <Check size={32} aria-hidden="true"/>
            <h2 ref={heading} tabIndex={-1}>Pet profile created!</h2>
            <p>{data.name}’s profile is now live on Petzo.</p>
            <button className="button" type="button" onClick={close}>Done</button>
          </div>
        ) : (
          <form noValidate onSubmit={event => {
            event.preventDefault();
            if (submitting || !validate()) return;
            if (step < 2) goTo(step + 1);
            else void submit();
          }}>
            <div className="registration-content" ref={content} inert={submitting}>
              <h2 ref={heading} tabIndex={-1}>{step === 0 ? `Tell us about your ${data.type.toLowerCase()}` : steps[step]}</h2>
              <div className="registration-fields" aria-busy={submitting}>
                {step === 0 && (
                  <>
                    <div className="registration-choices wide" role="group" aria-label="Pet type">
                      {[{type: 'Dog', Icon: Dog}, {type: 'Cat', Icon: Cat}].map(({type, Icon}) => (
                        <button key={type} type="button" aria-pressed={data.type === type} onClick={() => {
                          if (data.type !== type) {update('type', type); update('breed', '');}
                        }}><Icon size={20}/> {type}</button>
                      ))}
                    </div>
                    {field('name', 'Pet name', 'e.g. Shero', 80)}
                    <div className="intake-field" role="group" aria-label="Breed">
                      Breed
                      <BreedChoice value={data.breed} onChange={breed => update('breed', breed)} type={data.type}
                        anyLabel="Choose a breed" manualLabel="Type a breed"/>
                      <div className="registration-breed-options">
                        {['Mixed breed', 'Not sure'].map(breed => <button key={breed} type="button" aria-pressed={data.breed === breed} onClick={() => update('breed', breed)}>{breed}</button>)}
                      </div>
                      {errors.breed && <small role="alert">{errors.breed}</small>}
                    </div>
                    <div className="wide">
                      {data.ageMode === 'dob' ? (
                        <>
                          <BirthDateInput value={data.dob} error={errors.dob} onChange={dob => update('dob', dob)}/>
                          {displayedAge && <p className="registration-age">{displayedAge}</p>}
                        </>
                      ) : (
                        <div className="pet-age-fields">
                          <span>Approximate age</span>
                          <div>
                            <label>Years<input type="number" min="0" max="40" value={data.ageYears} onChange={event => update('ageYears', event.target.value)}/></label>
                            <label>Months<input type="number" min="0" max="11" value={data.ageMonths} onChange={event => update('ageMonths', event.target.value)}/></label>
                          </div>
                          {errors.age && <small className="field-error" role="alert">{errors.age}</small>}
                        </div>
                      )}
                      <button type="button" className="registration-link" onClick={() => update('ageMode', data.ageMode === 'dob' ? 'age' : 'dob')}>
                        {data.ageMode === 'dob' ? 'Enter approximate age instead' : 'Use date of birth instead'}
                      </button>
                    </div>
                    <div className="intake-field wide">
                      Gender
                      <div className="registration-choices" role="group" aria-label="Gender">
                        {['Male', 'Female'].map(gender => <button key={gender} type="button" aria-pressed={data.gender === gender} onClick={() => update('gender', gender)}>{gender}</button>)}
                      </div>
                      {errors.gender && <small role="alert">{errors.gender}</small>}
                    </div>
                  </>
                )}
                {step === 1 && (
                  <>
                    <IntakePhotos photos={photos} change={next => {setPhotos(next); setErrors(current => ({...current, photos: ''}));}} name={data.name} error={errors.photos || ''}/>
                    <div className="intake-field wide">
                      City
                      <CityAutocomplete value={data.city} onChange={city => {update('city', city); setAreas([]);}} ariaLabel="City" placeholder="e.g. Chennai"/>
                      {errors.city && <small role="alert">{errors.city}</small>}
                    </div>
                    <div className="wide"><AreaMultiSelect city={data.city} value={areas} onChange={setAreas} label="Nearby areas (optional)"/></div>
                    <details className="registration-optional wide">
                      <summary>Add a short bio <span>Optional</span></summary>
                      <label className="intake-field">Bio<textarea value={data.description} maxLength={3000} onChange={event => update('description', event.target.value)}/></label>
                    </details>
                  </>
                )}
                {step === 2 && (
                  <>
                    <div className="registration-preview wide">
                      {photos[0] && <img src={photos[0].url} alt={data.name}/>}
                      <div><h3>{data.name}</h3><p>{data.breed} · {data.gender} · {displayedAge}</p><p><MapPin size={15}/> {data.city}</p></div>
                    </div>
                    <button className="registration-link registration-edit wide" type="button" disabled={submitting} onClick={() => goTo(0)}>Edit pet details</button>
                    {field('owner', 'Your full name', 'e.g. Priya Kumar', 100)}
                    {field('email', 'Email address', 'you@example.com', 200)}
                    {field('ownerPhone', 'Phone number', 'e.g. +91 98765 43210', 30)}
                    <label className="intake-field wide">
                      Vaccination status
                      <select value={data.vaccination} onChange={event => update('vaccination', event.target.value)}>
                        <option value="Ask my veterinarian">Not sure</option>
                        <option>Up to date (owner reported)</option>
                        <option>Not up to date</option>
                      </select>
                    </label>
                    <details className="registration-optional wide">
                      <summary>Add health notes <span>Optional</span></summary>
                      <label className="intake-field">Health notes<textarea value={data.health} maxLength={2000} onChange={event => update('health', event.target.value)}/></label>
                    </details>
                    <label className="registration-check wide"><input type="checkbox" checked={data.confirmation} onChange={event => update('confirmation', event.target.checked)}/> I own this pet and confirm the details are accurate.</label>
                    <label className="registration-check wide"><input type="checkbox" checked={data.consent} onChange={event => update('consent', event.target.checked)}/> I agree to publish this profile and its photos on Petzo.</label>
                    {errors.consent && <small className="field-error wide" role="alert">{errors.consent}</small>}
                    <label className="registration-check wide"><input type="checkbox" checked={data.shareContactEmail} onChange={event => update('shareContactEmail', event.target.checked)}/> Share my email with people who want to contact me about this pet (optional).</label>
                    <p className="registration-privacy wide"><ShieldCheck size={19}/> Your email is shared only if you choose to share it.</p>
                    {submissionError && <p className="registration-error wide" role="alert">{submissionError}</p>}
                  </>
                )}
              </div>
            </div>
            <div className="registration-actions">
              <button className="registration-back" type="button" disabled={submitting} onClick={() => step ? goTo(step - 1) : close()}>
                <ArrowLeft size={16}/> {step ? 'Back' : 'Cancel'}
              </button>
              {step === 2 && <button type="button" className="registration-link registration-download" disabled={submitting} onClick={downloadDraft}><Download size={16}/> Download draft</button>}
              <button className="button" type="submit" disabled={submitting}>
                {step < 2 ? <>Continue <ArrowRight size={16}/></> : submitting ? 'Submitting…' : 'Create pet profile'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
