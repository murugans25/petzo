'use client';

import {useState} from 'react';
import {ChevronLeft, ChevronRight, MapPin, PawPrint, Plus, Search} from 'lucide-react';
import {photo} from '../lib/data';
import type {PublicPet, SiteSettings} from '../lib/catalog-types';

type HomeHeroProps = {
  pets: PublicPet[];
  settings: SiteSettings;
  discover: () => void;
  introduce: () => void;
  registerBreed: () => void;
  viewPet: (pet: PublicPet) => void;
};

export default function HomeHero({pets, settings, discover, introduce, registerBreed, viewPet}: HomeHeroProps) {
  const [position, setPosition] = useState(0);
  const index = pets.length ? position % pets.length : 0;
  const pet = pets[index];
  const petImage = pet?.image || pet?.images?.[0];
  const browse = (direction: number) => {
    setPosition(current => (current % pets.length + direction + pets.length) % pets.length);
  };

  return (
    <section className="breeding-hero" aria-labelledby="breeding-hero-title">
      <div className="breeding-hero-copy">
        <PawPrint className="breeding-hero-icon" size={28} aria-hidden="true"/>
        <h1 id="breeding-hero-title">{settings.heroTitle}<em>{settings.heroAccent}</em></h1>
        <div className="breeding-hero-actions">
          <button className="button" onClick={discover}><Search size={18}/> Find a mating partner</button>
          <button className="outline-button" onClick={introduce}><Plus size={18}/> Register your pet</button>
          <button className="outline-button" onClick={registerBreed}>Register a breed</button>
        </div>
      </div>

      <section className="breeding-carousel" aria-label="Registered pets" aria-roledescription={pet ? 'carousel' : undefined}>
        <div className="breeding-carousel-header">
          <h2>Meet the pets</h2>
          {pets.length > 1 && (
            <div className="breeding-carousel-controls">
              <button type="button" aria-label="Previous pet" onClick={() => browse(-1)}><ChevronLeft size={20}/></button>
              <button type="button" aria-label="Next pet" onClick={() => browse(1)}><ChevronRight size={20}/></button>
            </div>
          )}
        </div>
        <div aria-live="polite" aria-atomic="true">
          {pet ? (
            <div className="breeding-slide">
              <button className="breeding-portrait" type="button" onClick={() => viewPet(pet)} aria-label={`View ${pet.name}'s profile`}>
                <PawPrint size={44} aria-hidden="true"/>
                {petImage && (
                  <img key={petImage} src={photo(petImage)} alt="" fetchPriority={position === 0 ? 'high' : 'auto'}
                    onError={event => {event.currentTarget.hidden = true;}}/>
                )}
                <span className="breeding-pet-type">{pet.type}</span>
                <span className="breeding-slide-caption">
                  <strong>{pet.name}</strong>
                  <span>{pet.breed} · {pet.gender}</span>
                  {pet.location && <span><MapPin size={15}/> {pet.location}</span>}
                </span>
              </button>
              <div className="breeding-carousel-footer">
                <span>{index + 1} / {pets.length}</span>
                <button type="button" onClick={() => viewPet(pet)}>View profile</button>
              </div>
            </div>
          ) : (
            <div className="breeding-carousel-empty">
              <PawPrint size={30} aria-hidden="true"/>
              <p>Approved pet profiles will appear here.</p>
            </div>
          )}
        </div>
      </section>
    </section>
  );
}
