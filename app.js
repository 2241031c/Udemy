const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors',
  maxZoom: 19,
});

const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
  maxZoom: 19,
});

const terrainLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
  attribution: 'Tiles © Esri — Source: Esri, DeLorme, GEBCO, NOAA, National Geographic',
  maxZoom: 19,
});

const ndviLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}', {
  attribution: 'Tiles © Esri — National Geographic',
  maxZoom: 16,
  opacity: 0.85,
});

const map = L.map('map', {
  center: [56.4907, -4.2026],
  zoom: 7,
  layers: [satelliteLayer],
  zoomControl: false,
});

const baseMaps = {
  OpenStreetMap: osmLayer,
  Satellite: satelliteLayer,
};

L.control.zoom({
  position: 'topleft',
}).addTo(map);

satelliteLayer.on('tileerror', function () {
  if (!map.hasLayer(osmLayer)) {
    console.warn('Satellite tiles failed to load; falling back to OpenStreetMap.');
    map.addLayer(osmLayer);
  }
});

if (L.Control && L.Control.geocoder) {
  const geocoderControl = L.Control.geocoder({
    defaultMarkGeocode: false,
    placeholder: 'Search for a location...',
    errorMessage: 'Location not found',
    position: 'bottomright',
  }).on('markgeocode', function (e) {
    const center = e.geocode.center;
    map.setView(center, 14);
    const marker = L.marker(center).addTo(map);
    marker.bindPopup(e.geocode.name || 'Search result').openPopup();
  });

  geocoderControl.addTo(map);
} else {
  console.warn('Leaflet geocoder plugin is unavailable. Search control will not be displayed.');
}

const officeServiceUrl = 'https://maps.data.gov.scot/arcgis/rest/services/AgriculturalAreaOffices/MapServer/0/query';
const officeAreas = {
  kilwinning: { name: 'Kilwinning', query: 'Kilwinning' },
  benbecula: { name: 'Benbecula', query: 'Benbecula' },
  dumfries: { name: 'Dumfries', query: 'Dumfries' },
  elgin: { name: 'Elgin', query: 'Elgin' },
  galashiels: { name: 'Galashiels', query: 'Galashiels' },
  golspie: { name: 'Golspie', query: 'Golspie' },
  hamilton: { name: 'Hamilton', query: 'Hamilton' },
  inverness: { name: 'Inverness', query: 'Inverness' },
  oban: { name: 'Oban', query: 'Oban' },
  orkney: { name: 'Orkney', query: 'Orkney' },
  perth: { name: 'Perth', query: 'Perth' },
  portree: { name: 'Portree', query: 'Portree' },
  shetland: { name: 'Shetland', query: 'Shetland' },
  stornoway: { name: 'Stornoway', query: 'Stornoway' },
  inverurie: { name: 'Inverurie (Thainstone)', query: 'Inverurie (Thainstone)' },
  thurso: { name: 'Thurso', query: 'Thurso' },
};

let officeHighlight = null;

const scotlandBounds = [[54.8, -7.6], [60.6, -1.0]];

async function showOfficeArea(key) {
  if (officeHighlight) {
    map.removeLayer(officeHighlight);
    officeHighlight = null;
  }

  if (!key || key === 'none') {
    map.fitBounds(scotlandBounds, {
      padding: [20, 20],
    });
    return;
  }

  const office = officeAreas[key];
  if (!office) {
    return;
  }

  const whereClause = `aoname='${office.query.replace(/'/g, "''")}'`;
  const body = `where=${encodeURIComponent(whereClause)}&outFields=${encodeURIComponent('aoname,aocode,aocmd')}&returnGeometry=true&f=geojson`;

  try {
    const response = await fetch(officeServiceUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });

    if (!response.ok) {
      console.warn('Office boundary request failed', response.status, response.statusText);
      return;
    }

    const data = await response.json();
    if (!data || !data.features || data.features.length === 0) {
      console.warn('No office boundary found for', office.query);
      return;
    }

    officeHighlight = L.geoJSON(data, {
      style: {
        color: '#f97316',
        weight: 3,
        fillColor: '#f97316',
        fillOpacity: 0.12,
      },
    }).addTo(map);

    const bounds = officeHighlight.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, {
        padding: [40, 40],
      });
    }
  } catch (error) {
    console.warn('Failed to load office boundary:', error);
  }
}

const officeForm = document.getElementById('office-form');
officeForm.addEventListener('change', function (event) {
  if (event.target && event.target.name === 'office') {
    showOfficeArea(event.target.value);
  }
});

const basemapSelect = document.getElementById('basemap-select');
basemapSelect.addEventListener('change', function () {
  const selected = basemapSelect.value;
  
  // Remove all basemaps
  [osmLayer, satelliteLayer, terrainLayer, ndviLayer].forEach(layer => {
    if (map.hasLayer(layer)) {
      map.removeLayer(layer);
    }
  });
  
  // Add selected basemap
  switch (selected) {
    case 'osm':
      map.addLayer(osmLayer);
      break;
    case 'satellite':
      map.addLayer(satelliteLayer);
      break;
    case 'gee-terrain':
      map.addLayer(terrainLayer);
      break;
    case 'gee-ndvi':
      map.addLayer(ndviLayer);
      break;
    case 'topographic':
      map.addLayer(terrainLayer);
      break;
    default:
      map.addLayer(satelliteLayer);
  }
});


