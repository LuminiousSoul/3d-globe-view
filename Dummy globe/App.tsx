import React, { useState, useCallback } from 'react';
import Globe3D from './components/Globe3D';
import GestureControl from './components/GestureControl';
import UIOverlay from './components/UIOverlay';
import { GeminiService } from './services/geminiService';
import { MapLayer, GestureState, GlobePoint, ChatMessage } from './types';

// Create service instance outside component to avoid recreation
const geminiService = new GeminiService();

function App() {
  // --- State ---
  const [currentLayer, setCurrentLayer] = useState<MapLayer>(MapLayer.SATELLITE);
  
  // Gesture derived state for Globe Control
  const [rotationSpeed, setRotationSpeed] = useState({ x: 0, y: 0 });
  const [zoomFactor, setZoomFactor] = useState(1);
  
  // Navigation / AI State
  const [destination, setDestination] = useState<GlobePoint | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Welcome to GeoSphere. I can help you navigate. Try "Take me to Paris".',
      timestamp: Date.now()
    }
  ]);
  const [isProcessingAI, setIsProcessingAI] = useState(false);

  // --- Handlers ---

  const handleGestureUpdate = useCallback((state: GestureState) => {
    // 1. Rotation Logic
    // Screen center is 0.5, 0.5
    // Deadzone between 0.4 and 0.6
    const DEADZONE = 0.1;
    const CENTER = 0.5;

    let rotX = 0;
    let rotY = 0;

    if (state.detected) {
        // Horizontal
        if (state.handPosition.x < CENTER - DEADZONE) {
            rotX = -1; // Rotate Left
        } else if (state.handPosition.x > CENTER + DEADZONE) {
            rotX = 1; // Rotate Right
        }

        // Vertical
        if (state.handPosition.y < CENTER - DEADZONE) {
            rotY = 1; // Rotate Up
        } else if (state.handPosition.y > CENTER + DEADZONE) {
            rotY = -1; // Rotate Down
        }

        // Scale by distance from center for smooth analog feel
        rotX *= Math.abs(state.handPosition.x - CENTER) * 2; 
        rotY *= Math.abs(state.handPosition.y - CENTER) * 2;
    }

    setRotationSpeed({ x: rotX, y: rotY });

    // 2. Zoom Logic
    // Pinch distance < 0.05 is pinch. 
    // We map normalized pinch distance to zoom factor.
    // If pinching tightly (<0.03), zoom out. If slightly apart but active (<0.1), zoom in.
    // Actually, simpler:
    // If pinch detected (distance < 0.05) -> Zoom Out (fly higher)
    // If hand detected but NO pinch -> Zoom In (fly lower)? No, that's annoying.
    // Let's use pinch distance delta usually, but stateless is harder.
    // Let's go with: Pinch (< 0.04) = Zoom In. Wide Hand (> 0.15) = Zoom Out?
    // Safer: No auto zoom on gesture, just rotation, unless specific gesture is mapped.
    // Let's try: Pinch (< 0.04) = Zoom In slightly.
    
    let z = 1;
    if (state.detected) {
        if (state.isPinching) {
            z = 1.02; // Zoom In
        } else if (state.pinchDistance > 0.15) {
            // Optional: Zoom out if fingers spread wide? 
            // Maybe leave zoom to mouse/AI for stability
        }
    }
    setZoomFactor(z);

  }, []);

  const handleSendMessage = async (text: string) => {
    // Add User Message
    const userMsg: ChatMessage = {
        id: Date.now().toString(),
        role: 'user',
        text: text,
        timestamp: Date.now()
    };
    setChatMessages(prev => [...prev, userMsg]);
    setIsProcessingAI(true);

    // Call Gemini
    const response = await geminiService.processQuery(text);

    // Add Model Message
    const modelMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response.text,
        timestamp: Date.now()
    };
    setChatMessages(prev => [...prev, modelMsg]);
    
    // Update Destination if provided
    if (response.destination) {
        setDestination(response.destination);
    }
    
    setIsProcessingAI(false);
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
        {/* The 3D World */}
        <Globe3D 
            layer={currentLayer}
            rotationSpeed={rotationSpeed}
            zoomFactor={zoomFactor}
            destination={destination}
        />

        {/* The Overlay */}
        <UIOverlay 
            currentLayer={currentLayer}
            onLayerChange={setCurrentLayer}
            chatMessages={chatMessages}
            onSendMessage={handleSendMessage}
            isProcessing={isProcessingAI}
        />

        {/* Gesture Controller (Webcam) */}
        <GestureControl onGestureUpdate={handleGestureUpdate} />

        {/* Crosshair for Gesture Center Reference */}
        {/* Only show when camera is active? We don't have that state here easily without props. 
            But we can show a subtle center marker always. */}
        <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-8 pointer-events-none opacity-20">
            <div className="absolute top-1/2 left-0 w-full h-[1px] bg-white"></div>
            <div className="absolute top-0 left-1/2 h-full w-[1px] bg-white"></div>
        </div>
    </div>
  );
}

export default App;
