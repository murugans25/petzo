'use client';

import {Check, Search} from 'lucide-react';
import {photo} from '../lib/data';
import BreedChoice from './breed-choice';
import CityAutocomplete from './city-autocomplete';
import AreaMultiSelect from './area-multi-select';

type PetSearchProps = {
  type: string;
  setType: (value: string) => void;
  query: string;
  setQuery: (value: string) => void;
  location: string;
  setLocation: (value: string) => void;
  areas: string[];
  setAreas: (value: string[]) => void;
  gender: string;
  setGender: (value: string) => void;
  discover: () => void;
};

const petTypes = [
  {value: 'All pets', title: 'All pets', image: 'photo-1450778869180-41d0601e046e'},
  {value: 'Dog', title: 'Dogs', image: 'photo-1543466835-00a7907e9de1'},
  {value: 'Cat', title: 'Cats', image: 'photo-1573865526739-10659fec78a5'},
];

export default function PetSearch({type, setType, query, setQuery, location, setLocation, areas, setAreas, gender, setGender, discover}: PetSearchProps) {
  return (
    <section className="breeding-search" aria-labelledby="pet-search-title">
      <h2 id="pet-search-title">Find a mating partner</h2>
      <form onSubmit={event => {event.preventDefault(); discover();}}>
        <div className="breeding-search-types" role="group" aria-label="Pet type">
          {petTypes.map(item => (
            <button type="button" key={item.value} aria-pressed={type === item.value} onClick={() => setType(item.value)}>
              <img src={photo(item.image, 180)} alt="" loading="lazy"/>
              <span>{item.title}</span>
              {type === item.value && <Check size={16} aria-hidden="true"/>}
            </button>
          ))}
        </div>
        <div className="breeding-search-fields">
          <div role="group" aria-labelledby="breeding-search-breed">
            <span id="breeding-search-breed">Breed</span>
            <BreedChoice value={query} onChange={setQuery} type={type} anyLabel="Any breed" manualLabel="Or type a breed"/>
          </div>
          <div>
            <span>City</span>
            <CityAutocomplete value={location} onChange={city => {setLocation(city); setAreas([]);}} placeholder="Search for a city"/>
            <AreaMultiSelect city={location} value={areas} onChange={setAreas} label="Nearby areas" compact/>
          </div>
          <label>
            <span>Gender</span>
            <select value={gender} onChange={event => setGender(event.target.value)}>
              <option value="All">Any gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </label>
          <button className="button breeding-search-submit" type="submit"><Search size={19}/> Find a mate</button>
        </div>
      </form>
    </section>
  );
}
