import React, { useEffect, useRef, useState, useMemo } from 'react';
import Globe, { GlobeMethods } from 'react-globe.gl';
import { MapLayer, GlobePoint } from '../types';
import { LAYER_CONFIGS, INITIAL_CAM_POS } from '../constants';

interface Globe3DProps {
  layer: MapLayer;
  rotationSpeed: { x: number; y: number }; // Derived from gestures
  zoomFactor: number; // Derived from gestures
  destination?: GlobePoint | null;
}

const Globe3D: React.FC<Globe3DProps> = ({ layer, rotationSpeed, zoomFactor, destination }) => {
  const globeEl = useRef<GlobeMethods | undefined>(undefined);
  const [globeReady, setGlobeReady] = useState(false);
  const [points, setPoints] = useState<GlobePoint[]>([]);

  // Config based on layer
  const config = useMemo(() => LAYER_CONFIGS[layer], [layer]);

  // Handle destination updates (Fly To)
  useEffect(() => {
    if (destination && globeEl.current) {
      globeEl.current.pointOfView({
        lat: destination.lat,
        lng: destination.lng,
        altitude: 1.5, // Zoom in
      }, 2000);
      
      setPoints([destination]);
    }
  }, [destination]);

  // Handle continuous rotation from gestures
  useEffect(() => {
    let animationFrameId: number;

    const animate = () => {
      if (globeEl.current) {
        // Get current position
        const currentPos = globeEl.current.pointOfView();
        
        // Apply rotation
        // Determine sensitivity
        const SENSITIVITY = 0.5;
        const newLat = currentPos.lat - (rotationSpeed.y * SENSITIVITY);
        const newLng = currentPos.lng - (rotationSpeed.x * SENSITIVITY);

        // Apply Zoom (Pinch)
        // zoomFactor is usually 1.0 (no change), <1 (zoom out), >1 (zoom in)
        // Altitude range typically 0.1 to 10
        let newAlt = currentPos.altitude;
        if (zoomFactor !== 1) {
            // Smooth zoom interpolation
            const zoomDelta = (1 - zoomFactor) * 0.1;
            newAlt = Math.max(0.1, Math.min(newAlt + zoomDelta, 4.0));
        }

        globeEl.current.pointOfView({
          lat: newLat,
          lng: newLng,
          altitude: newAlt
        });
      }
      animationFrameId = requestAnimationFrame(animate);
    };

    if (rotationSpeed.x !== 0 || rotationSpeed.y !== 0 || zoomFactor !== 1) {
      animate();
    }

    return () => cancelAnimationFrame(animationFrameId);
  }, [rotationSpeed, zoomFactor]);

  return (
    <div className="absolute inset-0 z-0">
      <Globe
        ref={globeEl}
        globeImageUrl={config.globeUrl}
        bumpImageUrl={config.bumpUrl || undefined}
        backgroundImageUrl={config.backgroundUrl}
        atmosphereColor="lightskyblue"
        atmosphereAltitude={0.15}
        onGlobeReady={() => {
            setGlobeReady(true);
            globeEl.current?.pointOfView(INITIAL_CAM_POS, 0);
        }}
        
        // Labels/Points
        labelsData={points}
        labelLat={d => (d as GlobePoint).lat}
        labelLng={d => (d as GlobePoint).lng}
        labelText={d => (d as GlobePoint).label || ''}
        labelSize={1.5}
        labelDotRadius={1}
        labelColor={() => 'rgba(255, 165, 0, 0.75)'}
        labelResolution={2}
      />
      
      {!globeReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-black text-white">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="font-tech text-blue-400 tracking-widest animate-pulse">INITIALIZING GEOSPHERE...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Globe3D;
