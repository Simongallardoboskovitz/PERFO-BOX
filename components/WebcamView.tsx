import React, { useRef, useEffect, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import * as tf from '@tensorflow/tfjs';
import type { DetectedObject } from '../types';
import NoCameraIcon from './icons/NoCameraIcon';

interface WebcamViewProps {
  onModelLoad: (loaded: boolean) => void;
}

// Un banco de nombres de objetos simples y cotidianos
const NAME_BANK = [
  'Lámpara', 'Silla', 'Mesa', 'Botella', 'Libro', 'Pluma', 'Taza', 'Plato', 'Tenedor', 'Cuchara',
  'Llave', 'Teléfono', 'Reloj', 'Zapatos', 'Sombrero', 'Bolso', 'Caja', 'Puerta', 'Ventana', 'Nube'
];

const PIXELS_TO_CM = 0.1; // Factor de conversión arbitrario

const WebcamView = forwardRef<HTMLCanvasElement, WebcamViewProps>(({ onModelLoad }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [model, setModel] = useState<cocoSsd.ObjectDetection | null>(null);
  const [error, setError] = useState<string | null>(null);
  const animationFrameId = useRef<number>();
  
  // Estado para el sistema de coordenadas
  const [origins, setOrigins] = useState<Record<number, { x: number, y: number }>>({});
  const [isTrackingReady, setIsTrackingReady] = useState(false);
  const personCountRef = useRef<number>(0);

  // Exponer el ref del canvas al componente padre (App.tsx)
  useImperativeHandle(ref as any, () => canvasRef.current);

  useEffect(() => {
    const loadModel = async () => {
      try {
        await tf.setBackend('webgl');
        await tf.ready();
        const loadedModel = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
        setModel(loadedModel);
        onModelLoad(true);
      } catch (err) {
        console.error("Failed to load model", err);
        setError("Failed to load AI model. Please refresh the page.");
        onModelLoad(false);
      }
    };
    loadModel();
  }, [onModelLoad]);

  const startWebcam = useCallback(async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && videoRef.current) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 }, // Mayor resolución
        });
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setError(null);
        // Iniciar temporizador de 3 segundos para establecer sistemas de coordenadas
        setTimeout(() => {
            setIsTrackingReady(true);
        }, 3000);
      } catch (err) {
        console.error("Error accessing webcam", err);
        setError("Could not access webcam. Please check permissions.");
      }
    }
  }, []);

  const stopWebcam = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
  }, []);

  const detectFrame = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !model || videoRef.current.readyState < 3) {
      animationFrameId.current = requestAnimationFrame(detectFrame);
      return;
    }

    const predictions: DetectedObject[] = await model.detect(videoRef.current);
    const people = predictions.filter(p => p.class === 'person' && p.score > 0.6);
    
    // Si el número de personas cambia, reiniciar los orígenes para recalibrar
    if (people.length !== personCountRef.current) {
        personCountRef.current = people.length;
        setOrigins({});
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;

    ctx.save();
    ctx.scale(-1, 1);
    ctx.translate(-canvas.width, 0);
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    people.forEach((person, i) => {
      const [x, y, width, height] = person.bbox.map(val => Math.round(val));
      const mirroredX = canvas.width - x - width;
      const centerX = mirroredX + width / 2;
      const centerY = y + height / 2;

      // Manejar origen del sistema de coordenadas
      if (isTrackingReady && !origins[i]) {
          setOrigins(prev => ({...prev, [i]: {x: centerX, y: centerY}}))
      }
      
      // Dibujar Cuadro Delimitador
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.strokeRect(mirroredX, y, width, height);

      // Dibujar Etiqueta de Nombre
      const name = NAME_BANK[i % NAME_BANK.length];
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '16px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(name, mirroredX + width / 2, y - 10);

      // Dibujar Coordenadas
      if(isTrackingReady && origins[i]) {
          const origin = origins[i];
          const dx = ((centerX - origin.x) * PIXELS_TO_CM).toFixed(1);
          const dy = ((centerY - origin.y) * PIXELS_TO_CM).toFixed(1);
          const coordText = `(x:${dx}, y:${dy})cm`;

          ctx.font = '12px monospace';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          
          // Arriba-izquierda
          ctx.textAlign = 'right';
          ctx.fillText(coordText, mirroredX - 8, y - 8);
          
          // Arriba-derecha
          ctx.textAlign = 'left';
          ctx.fillText(coordText, mirroredX + width + 8, y - 8);

          // Abajo-izquierda
          ctx.textAlign = 'right';
          ctx.fillText(coordText, mirroredX - 8, y + height + 18);

          // Abajo-derecha
          ctx.textAlign = 'left';
          ctx.fillText(coordText, mirroredX + width + 8, y + height + 18);
      }
    });

    animationFrameId.current = requestAnimationFrame(detectFrame);
  }, [model, isTrackingReady, origins]);

  useEffect(() => {
    // Iniciar automáticamente la webcam cuando el modelo está cargado
    if (model) {
      startWebcam();
    }
    return () => stopWebcam();
  }, [model, startWebcam, stopWebcam]);

  useEffect(() => {
    // Volver a ejecutar la detección cuando el video esté listo
    if (videoRef.current) {
        const handleCanPlay = () => {
            if(animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
            detectFrame();
        }
        videoRef.current.addEventListener('canplay', handleCanPlay);
        return () => {
            if (videoRef.current) {
                // eslint-disable-next-line react-hooks/exhaustive-deps
                videoRef.current.removeEventListener('canplay', handleCanPlay)
            }
        }
    }
  }, [detectFrame]);

  return (
    <div className="w-full h-full flex items-center justify-center">
      {/* El contenedor mantiene la relación de aspecto */}
      <div className="w-full h-full max-w-full max-h-full aspect-video relative bg-black rounded-lg overflow-hidden border-2 border-gray-700 shadow-lg shadow-cyan-500/10">
        <video ref={videoRef} className="absolute w-full h-full object-cover hidden" playsInline />
        <canvas ref={canvasRef} className="w-full h-full object-contain" />
         {!model && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 z-10 p-4">
               <NoCameraIcon />
               <p className="mt-4 text-center">La webcam se activará automáticamente.</p>
            </div>
         )}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900 bg-opacity-75 text-white z-20 p-4">
              <p className="font-bold">Error</p>
              <p className="text-center">{error}</p>
          </div>
        )}
      </div>
    </div>
  );
});

export default WebcamView;