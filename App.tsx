import React, { useState, useRef } from 'react';
import WebcamView from './components/WebcamView';
import RecordIcon from './components/icons/RecordIcon';

const App: React.FC = () => {
  const [modelLoaded, setModelLoaded] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const handleStartRecording = () => {
    if (canvasRef.current) {
      const stream = canvasRef.current.captureStream(30); // 30 fps
      
      const options = {
        mimeType: 'video/mp4',
        videoBitsPerSecond: 5000000, // 5 Mbps
      };

      try {
        mediaRecorderRef.current = new MediaRecorder(stream, options);
      } catch (e) {
        console.error("Error creating MediaRecorder:", e);
        alert(`Could not start recording. Your browser may not support the requested format (${options.mimeType}).`);
        return;
      }
      
      recordedChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/mp4' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        document.body.appendChild(a);
        a.style.display = 'none';
        a.href = url;
        a.download = 'caja-capture.mp4';
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <main className="h-screen w-screen bg-black text-gray-200 font-mono flex items-center justify-center overflow-hidden relative">
      <WebcamView 
        ref={canvasRef}
        onModelLoad={setModelLoaded}
      />
      
      {!modelLoaded && (
           <div className="absolute inset-0 bg-black bg-opacity-75 flex flex-col items-center justify-center z-20">
              <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-white"></div>
              <p className="text-white mt-4 text-lg">Cargando Modelo de IA...</p>
          </div>
      )}

      {modelLoaded && (
        <button
          onClick={isRecording ? handleStopRecording : handleStartRecording}
          aria-label={isRecording ? 'Detener Grabación' : 'Capturar Animación'}
          className={`absolute bottom-8 left-1/2 -translate-x-1/2 z-30 p-4 rounded-full transition-all duration-300 shadow-lg flex items-center justify-center ${
            isRecording 
              ? 'bg-black text-white border-2 border-white animate-pulse' 
              : 'bg-white text-black hover:bg-gray-200'
          }`}
        >
          <RecordIcon isRecording={isRecording} />
        </button>
      )}
    </main>
  );
};

export default App;
