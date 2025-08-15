import React from 'react';

interface RecordIconProps {
  isRecording: boolean;
}

const RecordIcon: React.FC<RecordIconProps> = ({ isRecording }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24" stroke="none">
    {isRecording ? (
      // Stop icon (square)
      <path d="M6 6h12v12H6z" />
    ) : (
      // Record icon (circle)
      <path d="M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0" />
    )}
  </svg>
);

export default RecordIcon;
