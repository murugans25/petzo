import {Check} from 'lucide-react';
import {photo} from '../lib/data';
import '../app/match-filters.css';

const dogFace = 'photo-1543466835-00a7907e9de1';
const catFace = 'photo-1573865526739-10659fec78a5';
const options = [
  {value: 'All pets', label: 'All pets', faces: [dogFace, catFace]},
  {value: 'Dog', label: 'Dogs', faces: [dogFace]},
  {value: 'Cat', label: 'Cats', faces: [catFace]},
];

export default function MatchPetTypes({value, onChange}: {value: string; onChange: (value: string) => void}) {
  return (
    <div className="match-pet-types" role="group" aria-label="Pet type">
      {options.map(option => (
        <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
          <span className="match-pet-faces" aria-hidden="true">
            {option.faces.map(face => <img key={face} src={photo(face)} alt="" width={46} height={46}/>)}
          </span>
          <span>{option.label}</span>
          {value === option.value && <span className="match-pet-selected" aria-hidden="true"><Check size={12}/></span>}
        </button>
      ))}
    </div>
  );
}
