import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker, DrawingUtils } from '@mediapipe/tasks-vision';
import { GestureState } from '../types';
import { Camera, ScanFace } from 'lucide-react';

interface GestureControlProps {
  onGestureUpdate: (state: GestureState) => void;
}

const GestureControl: React.FC<GestureControlProps> = ({ onGestureUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number | null>(null);

  // Initialize MediaPipe
  useEffect(() => {
    const initMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        landmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 1
        });
        
        setIsLoading(false);
      } catch (e) {
        console.error("Failed to load MediaPipe:", e);
        setError("AI Vision Init Failed");
        setIsLoading(false);
      }
    };

    initMediaPipe();
  }, []);

  // Initialize Camera and Start Loop
  const toggleCamera = async () => {
    if (isActive) {
      // Stop
      setIsActive(false);
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      return;
    }

    // Start
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError("Webcam not supported");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.addEventListener('loadeddata', predictWebcam);
      }
      setIsActive(true);
      setError(null);
    } catch (e) {
      setError("Camera Access Denied");
    }
  };

  const predictWebcam = () => {
    if (!videoRef.current || !canvasRef.current || !landmarkerRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;

    // Adjust canvas to match video
    if (canvas.width !== video.videoWidth) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
    }

    let startTimeMs = performance.now();
    
    if (video.currentTime > 0) {
        const result = landmarkerRef.current.detectForVideo(video, startTimeMs);

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Default State
        let gestureState: GestureState = {
            isPinching: false,
            pinchDistance: 0,
            handPosition: { x: 0.5, y: 0.5 },
            detected: false
        };

        if (result.landmarks && result.landmarks.length > 0) {
            const landmarks = result.landmarks[0];
            
            // Draw skeleton
            const drawingUtils = new DrawingUtils(ctx);
            drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, { color: '#00FF00', lineWidth: 2 });
            drawingUtils.drawLandmarks(landmarks, { color: '#FF0000', lineWidth: 1, radius: 2 });

            // 1. Calculate Hand Position (using Wrist or Index base)
            // Landmarks: 0 = wrist, 9 = middle finger mcp
            const centerPoint = landmarks[9];
            gestureState.detected = true;
            gestureState.handPosition = {
                x: 1 - centerPoint.x, // Mirror X for intuitive control
                y: centerPoint.y
            };

            // 2. Calculate Pinch (Thumb Tip 4 -> Index Tip 8)
            const thumbTip = landmarks[4];
            const indexTip = landmarks[8];
            const distance = Math.sqrt(
                Math.pow(thumbTip.x - indexTip.x, 2) + Math.pow(thumbTip.y - indexTip.y, 2)
            );

            // Distance threshold for pinch
            // Roughly 0.05 to 0.1 depending on camera distance, but let's pass normalized distance
            gestureState.pinchDistance = distance;
            gestureState.isPinching = distance < 0.05;

            // Visual feedback for pinch
            if (gestureState.isPinching) {
                ctx.beginPath();
                ctx.arc(
                    (1 - ((thumbTip.x + indexTip.x) / 2)) * canvas.width, // Mirror X
                    ((thumbTip.y + indexTip.y) / 2) * canvas.height, 
                    10, 0, 2 * Math.PI
                );
                ctx.fillStyle = 'rgba(0, 255, 255, 0.5)';
                ctx.fill();
            }
        }

        onGestureUpdate(gestureState);
    }

    if (isActive) {
        requestRef.current = requestAnimationFrame(predictWebcam);
    }
  };
  
  // Cleanup
  useEffect(() => {
    return () => {
        if(requestRef.current) cancelAnimationFrame(requestRef.current);
    }
  }, [isActive]);

  return (
    <div className="fixed bottom-4 left-4 z-50 flex flex-col items-start gap-2">
      <div className={`relative overflow-hidden rounded-lg border border-white/20 shadow-2xl transition-all duration-300 ${isActive ? 'w-48 h-36 bg-black/50' : 'w-0 h-0 opacity-0'}`}>
        <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover opacity-50 transform scale-x-[-1]" autoPlay playsInline muted />
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full object-cover transform scale-x-[-1]" />
        
        {/* Detection Status */}
        <div className="absolute top-2 left-2">
            <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-[10px] text-green-400 font-mono">VISION ACTIVE</span>
            </div>
        </div>
      </div>

      <button
        onClick={toggleCamera}
        disabled={isLoading}
        className={`
            group flex items-center gap-2 px-4 py-3 rounded-full backdrop-blur-md border transition-all duration-300
            ${isActive 
                ? 'bg-red-500/20 border-red-500/50 hover:bg-red-500/40 text-red-200' 
                : 'bg-blue-600/20 border-blue-400/30 hover:bg-blue-600/40 hover:border-blue-400/60 text-blue-200'}
        `}
      >
        {isLoading ? (
            <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
        ) : isActive ? (
            <ScanFace className="w-5 h-5" />
        ) : (
            <Camera className="w-5 h-5" />
        )}
        <span className="font-tech text-sm tracking-wider">
            {isLoading ? 'LOADING AI...' : isActive ? 'STOP GESTURES' : 'ENABLE GESTURES'}
        </span>
      </button>

      {error && (
        <div className="bg-red-900/80 text-red-100 text-xs px-3 py-1 rounded border border-red-500/50">
            {error}
        </div>
      )}
    </div>
  );
};

export default GestureControl;
