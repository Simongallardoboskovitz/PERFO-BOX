import React, { useState } from 'react';
import CameraIcon from './icons/CameraIcon';
import FilterIcon from './icons/FilterIcon';

interface ControlPanelProps {
  isWebcamOn: boolean;
  isFilterOn: boolean;
  toggleWebcam: () => void;
  toggleFilter: () => void;
  personCount: number;
  tags: Record<number, string[]>;
  onTagsChange: (personId: number, tags: string[]) => void;
  modelLoaded: boolean;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  isWebcamOn,
  isFilterOn,
  toggleWebcam,
  toggleFilter,
  personCount,
  tags,
  onTagsChange,
  modelLoaded
}) => {
  return (
    <div className="h-full flex flex-col">
      <h1 className="text-3xl font-bold text-cyan-300 tracking-wider mb-2">Hologram AI</h1>
      <p className="text-gray-400 mb-6">Real-time body detection & tagging.</p>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <button
          onClick={toggleWebcam}
          disabled={!modelLoaded}
          className={`flex items-center justify-center p-4 rounded-md text-white font-semibold transition-all duration-300 ${
            isWebcamOn ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'
          } disabled:bg-gray-600 disabled:cursor-not-allowed`}
        >
          <CameraIcon />
          <span className="ml-2">{isWebcamOn ? 'Stop' : 'Start'}</span>
        </button>
        <button
          onClick={toggleFilter}
          className={`flex items-center justify-center p-4 rounded-md text-white font-semibold transition-all duration-300 ${
            isFilterOn ? 'bg-cyan-500 hover:bg-cyan-600' : 'bg-gray-600 hover:bg-gray-700'
          }`}
        >
          <FilterIcon />
          <span className="ml-2">{isFilterOn ? 'Filter On' : 'Filter Off'}</span>
        </button>
      </div>

      <div className="flex-grow overflow-y-auto pr-2 -mr-2">
        <h2 className="text-xl font-semibold text-cyan-400 mb-4 border-b border-gray-700 pb-2">Detected Subjects ({personCount})</h2>
        {personCount > 0 ? (
          <div className="space-y-4">
            {Array.from({ length: personCount }, (_, i) => (
              <PersonTagger key={i} personId={i} currentTags={tags[i] || []} onTagsChange={onTagsChange} />
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-500 py-10">
            <p>No subjects detected.</p>
            {!isWebcamOn && <p className="mt-2">Start the webcam to begin scanning.</p>}
          </div>
        )}
      </div>
    </div>
  );
};

interface PersonTaggerProps {
  personId: number;
  currentTags: string[];
  onTagsChange: (personId: number, tags: string[]) => void;
}

const PersonTagger: React.FC<PersonTaggerProps> = ({ personId, currentTags, onTagsChange }) => {
  const [inputValue, setInputValue] = useState('');

  const addTag = () => {
    if (inputValue && !currentTags.includes(inputValue)) {
      onTagsChange(personId, [...currentTags, inputValue.trim()]);
      setInputValue('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    onTagsChange(personId, currentTags.filter(tag => tag !== tagToRemove));
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
        addTag();
    }
  };

  return (
    <div className="bg-gray-800 p-4 rounded-lg border border-gray-700">
      <h3 className="font-bold text-lg text-white mb-3">Subject ID: {personId}</h3>
      <div className="flex mb-3">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add attribute tag..."
          className="flex-grow bg-gray-900 border border-gray-600 rounded-l-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-cyan-500 text-white"
        />
        <button
          onClick={addTag}
          className="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-4 rounded-r-md transition-colors"
        >
          Add
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {currentTags.map(tag => (
          <span key={tag} className="bg-cyan-800 text-cyan-200 text-sm font-medium px-3 py-1 rounded-full flex items-center">
            {tag}
            <button onClick={() => removeTag(tag)} className="ml-2 text-cyan-200 hover:text-white">
              &times;
            </button>
          </span>
        ))}
      </div>
    </div>
  );
};


export default ControlPanel;
