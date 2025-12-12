import { MapLayer } from './types';

export const LAYER_CONFIGS = {
  [MapLayer.SATELLITE]: {
    name: "Satellite",
    globeUrl: "//unpkg.com/three-globe/example/img/earth-blue-marble.jpg",
    bumpUrl: "//unpkg.com/three-globe/example/img/earth-topology.png",
    backgroundUrl: "//unpkg.com/three-globe/example/img/night-sky.png"
  },
  [MapLayer.NIGHT_LIGHTS]: {
    name: "Night Lights",
    globeUrl: "//unpkg.com/three-globe/example/img/earth-night.jpg",
    bumpUrl: "//unpkg.com/three-globe/example/img/earth-topology.png",
    backgroundUrl: "//unpkg.com/three-globe/example/img/night-sky.png"
  },
  [MapLayer.TOPOGRAPHY]: {
    name: "Topography",
    globeUrl: "//unpkg.com/three-globe/example/img/earth-topology.png",
    bumpUrl: "//unpkg.com/three-globe/example/img/earth-topology.png",
    backgroundUrl: "//unpkg.com/three-globe/example/img/night-sky.png"
  },
  [MapLayer.OSM_LIGHT]: {
    name: "Light Map",
    // Using a light texture approximation for "OSM" style on simple globes
    globeUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Equirectangular_projection_SW.jpg/1024px-Equirectangular_projection_SW.jpg", 
    bumpUrl: null,
    backgroundUrl: "//unpkg.com/three-globe/example/img/night-sky.png"
  }
};

export const INITIAL_CAM_POS = { lat: 20, lng: 0, altitude: 2.5 };
