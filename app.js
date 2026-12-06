/* A deliberately fictional weather scenario over real imagery and terrain. */
(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const places = [
    { id: 'macon', name: 'Mâcon & le Mâconnais', subtitle: 'Saône-et-Loire · Bourgogne', center: [4.75, 46.29], zoom: 10.5, pitch: 55, bearing: -25, fog: 400 },
    { id: 'chasselas', name: 'Chasselas', subtitle: 'Saône-et-Loire · Mâconnais', center: [4.719, 46.275], zoom: 11.5, pitch: 55, bearing: -25, fog: 400 },
    { id: 'bornand', name: 'Le Grand-Bornand', subtitle: 'Haute-Savoie · Massif des Aravis', center: [6.427, 45.942], zoom: 10.8, pitch: 58, bearing: -28, fog: 1400 },
    { id: 'chinaillon', name: 'Le Chinaillon', subtitle: 'Haute-Savoie · Grand-Bornand', center: [6.46, 45.9755], zoom: 11.2, pitch: 58, bearing: -20, fog: 1400 },
    { id: 'savoie', name: 'Les Bauges', subtitle: 'Savoie · Alpes', center: [6.17, 45.68], zoom: 10, pitch: 56, bearing: -22, fog: 1300 },
    { id: 'france', name: 'Toute la France', subtitle: 'Explorer le territoire', center: [2.4, 46.55], zoom: 5.2, pitch: 35, bearing: 0, fog: 1000 }
  ];
  // Selected, indicative summits. They are shown only when their altitude exceeds
  // the simulated fog top. This is not a comprehensive or navigational database.
  const peaks = [
    ['Roche de Solutré',493,4.71806,46.29861], ['Roche de Vergisson',487,4.715624,46.314411],
    ['Mont de Pouilly',481,4.7223,46.2874], ['Mont Saint-Romain',579,4.754634,46.492417],
    ['Mont Brouilly',484,4.653482,46.10867], ['Mont Saint-Rigaud',1009,4.48694,46.20806],
    ['Pointe Percée',2750,6.5556,45.95583], ['Mont Lachat de Châtillon',2050,6.477275,45.95874],
    ['Roc des Tours',1994,6.42653,45.974176], ['La Tournette',2351,6.2861,45.82722],
    ['Mont Blanc',4807,6.864717,45.832627],
    ['Mont Trélod',2181,6.19639,45.69278], ['Mont Colombier',2045,6.1194,45.6444],
    ['Grand Colombier',1534,5.76083,45.90111], ['Crêt de la Neige',1720,5.9425,46.2722],
    ['Puy de Dôme',1465,2.964141,45.772515], ['Puy de Sancy',1885,2.81417,45.52833],
    ['Grand Ballon',1424,7.09806,47.90083], ['Hohneck',1363,7.01639,48.0375],
    ['Mont Ventoux',1909,5.278298,44.173955], ['Pic du Midi de Bigorre',2877,0.14278,42.93639],
    ['Vignemale',3298,-0.1472,42.77389], ['Monte Cinto',2706,8.94556,42.37972]
  ];
  const fogFactors = [.92,.92,.92,.92,.94,.98,1.04,1.08,1.08,1.04,1,.95,.9,.85,.8,.78,.8,.84,.88,.92,.95,.97,.96,.94];
  const hour = $('#hour');
  const placesDialog = $('#places-dialog');
  const aboutDialog = $('#about-dialog');
  let selected = places[0];
  let fogAltitude = selected.fog;
  let map = null;
  let currentPopup = null;
  let markerList = [];
  let searchTimer = null;
  let searchAbort = null;
  let queryVersion = 0;
  let mapReady = false;
  const settingsKey = 'nuages-reglages-v1';
  const defaults = {opacity: 60, showPeaks: true, reduceMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches};
  let settings = {...defaults};
  try {
    const storedSettings = JSON.parse(localStorage.getItem(settingsKey) || '{}');
    if (Number.isFinite(storedSettings.opacity)) settings.opacity = Math.max(0, Math.min(90, Math.round(storedSettings.opacity / 5) * 5));
    if (typeof storedSettings.showPeaks === 'boolean') settings.showPeaks = storedSettings.showPeaks;
    if (typeof storedSettings.reduceMotion === 'boolean') settings.reduceMotion = storedSettings.reduceMotion;
  } catch (error) { console.warn('Réglages indisponibles :', error); }
  function updateSettings(save = false) {
    $('#fog-opacity').value = String(settings.opacity);
    $('#opacity-output').value = `${settings.opacity} %`;
    $('#fog-opacity').style.setProperty('--progress', `${settings.opacity / 90 * 100}%`);
    $('#show-peaks').checked = settings.showPeaks;
    $('#reduce-motion').checked = settings.reduceMotion;
    document.documentElement.dataset.reduceMotion = String(settings.reduceMotion);
    if (save) {
      try { localStorage.setItem(settingsKey, JSON.stringify(settings)); }
      catch (error) { console.warn('Impossible de conserver les réglages :', error); }
    }
    updateMarkers();
    if (map) map.triggerRepaint();
  }
  let installPrompt = null;
  const favoritesKey = 'nuages-favoris-v1';
  let favorites = [];
  try {
    const stored = JSON.parse(localStorage.getItem(favoritesKey) || '[]');
    if (Array.isArray(stored)) favorites = stored.filter(place => place && typeof place.id === 'string' && typeof place.name === 'string' && typeof place.subtitle === 'string' && Array.isArray(place.center) && place.center.length === 2 && place.center.every(Number.isFinite) && ['zoom','pitch','bearing','fog'].every(key => Number.isFinite(place[key]))).slice(0, 30);
  } catch (error) { console.warn('Favoris indisponibles :', error); }
  function updateFavoriteButton() {
    const saved = favorites.some(place => place.id === selected.id);
    const button = $('#save-place');
    button.setAttribute('aria-pressed', String(saved));
    button.setAttribute('aria-label', saved ? 'Retirer ce lieu des favoris' : 'Enregistrer ce lieu dans mes favoris');
    button.title = saved ? 'Retirer des favoris' : 'Enregistrer dans mes favoris';
  }
  function toggleFavorite() {
    const index = favorites.findIndex(place => place.id === selected.id);
    const next = index === -1 ? [selected, ...favorites].slice(0, 30) : favorites.filter(place => place.id !== selected.id);
    try {
      localStorage.setItem(favoritesKey, JSON.stringify(next));
      favorites = next;
      updateFavoriteButton();
    } catch (error) {
      alert('Impossible d’enregistrer ce lieu sur cet appareil. Vérifiez les réglages de stockage du navigateur.');
    }
  }

  function scenario() {
    const h = Number(hour.value);
    return {
      hour: h,
      top: Math.max(50, Math.round(selected.fog * fogFactors[h] / 50) * 50),
      night: h < 7 || h >= 19,
      highCloud: h >= 13 && h <= 16
    };
  }
  const formatAltitude = (n) => n.toLocaleString('fr-FR');
  function updateScenario() {
    const state = scenario();
    fogAltitude = state.top;
    $('#fog-altitude').innerHTML = `${formatAltitude(state.top)} <small>m</small>`;
    $('#time-output').value = `${String(state.hour).padStart(2, '0')}:00`;
    hour.setAttribute('aria-valuetext', `${state.hour} heures`);
    hour.style.setProperty('--progress', `${state.hour / 23 * 100}%`);
    const sky = $('#sky-status');
    sky.classList.toggle('is-night', state.night);
    sky.classList.toggle('is-cloudy', !state.night && state.highCloud);
    if (state.night) {
      $('#sky-title').textContent = 'C’est la nuit dans ce scénario';
      $('#sky-description').textContent = 'Pas de soleil, même au-dessus';
      $('#sky-svg use').setAttribute('href', '#i-moon');
    } else if (state.highCloud) {
      $('#sky-title').textContent = 'Soleil incertain au-dessus';
      $('#sky-description').textContent = 'D’autres nuages peuvent le masquer';
      $('#sky-svg use').setAttribute('href', '#i-cloud');
    } else {
      $('#sky-title').textContent = 'Soleil possible au-dessus';
      $('#sky-description').textContent = 'Si aucun nuage ne le masque';
      $('#sky-svg use').setAttribute('href', '#i-sun');
    }
    updateMarkers();
    if (currentPopup) { currentPopup.remove(); currentPopup = null; }
    if (map) map.triggerRepaint();
  }
  function updateMarkers() {
    const zoom = map ? map.getZoom() : 0;
    const occupied = [];
    markerList.forEach(({ element, altitude, coordinates }) => {
      let visible = settings.showPeaks && altitude > fogAltitude && zoom >= 7.8;
      if (visible && map) {
        const point = map.project(coordinates);
        visible = point.x > -80 && point.x < map.getContainer().clientWidth + 80 && point.y > -30 && point.y < map.getContainer().clientHeight + 40;
        if (visible && occupied.some(other => Math.abs(point.x - other.x) < 100 && Math.abs(point.y - other.y) < 36)) visible = false;
        if (visible) occupied.push(point);
      }
      element.hidden = !visible;
      element.style.display = visible ? '' : 'none';
    });
  }

  function paddingForViewport() {
    const mobile = window.innerWidth <= 700;
    if (mobile) return { top: 100, bottom: Math.min($('#map').clientHeight - 150, $('.sheet').offsetHeight + 20), left: 0, right: 0 };
    return { top: 15, bottom: 20, left: Math.min(440, Math.round(window.innerWidth * .4)), right: 10 };
  }
  function refreshPadding() {
    if (map) map.setPadding(paddingForViewport());
  }
  function moveTo(place) {
    selected = place;
    $('#place-name').textContent = place.name;
    updateFavoriteButton();
    updateScenario();
    if (map) {
      map.flyTo({center: place.center, zoom: place.zoom, pitch: place.pitch, bearing: place.bearing, duration: settings.reduceMotion ? 0 : 1800, essential: true});
      updatePitchButton(place.pitch);
    }
  }
  function updatePitchButton(pitch) {
    const threeDimensional = pitch > 20;
    $('#toggle-pitch').textContent = threeDimensional ? '3D' : '2D';
    $('#toggle-pitch').setAttribute('aria-label', threeDimensional ? 'Passer en vue de dessus' : 'Passer en vue 3D');
  }

  // One translucent surface at the selected top altitude. Terrain depth testing
  // lets the true terrain protrude through it instead of drawing an image overlay.
  function createFogLayer() {
    return {
      id: 'simulated-fog', type: 'custom', renderingMode: '3d',
      onAdd(mapInstance, gl) {
        this.map = mapInstance;
        const vertex = `attribute vec3 a_pos; uniform mat4 u_matrix; varying vec2 v_pos;
          void main() { v_pos = a_pos.xy; gl_Position = u_matrix * vec4(a_pos, 1.0); }`;
        const fragment = `precision mediump float; varying vec2 v_pos; uniform float u_opacity;
          void main() { float pattern = sin(v_pos.x * 14000.0) * sin(v_pos.y * 15000.0);
          gl_FragColor = vec4(0.96, 0.985, 0.965, clamp(u_opacity * (1.0 + pattern * 0.04), 0.0, 1.0)); }`;
        const compile = (type, source) => {
          const shader = gl.createShader(type);
          gl.shaderSource(shader, source);
          gl.compileShader(shader);
          if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
          return shader;
        };
        this.vertexShader = compile(gl.VERTEX_SHADER, vertex);
        this.fragmentShader = compile(gl.FRAGMENT_SHADER, fragment);
        this.program = gl.createProgram();
        gl.attachShader(this.program, this.vertexShader);
        gl.attachShader(this.program, this.fragmentShader);
        gl.linkProgram(this.program);
        if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(this.program));
        this.buffer = gl.createBuffer();
      },
      render(gl, matrix) {
        // MapLibre GL JS 4.7.1 draws custom layers relative to the terrain
        // elevation at the camera centre. Compensate that offset so that the
        // simulated top is an elevation above sea level, not above the valley.
        const centerElevation = this.map.transform.elevation || 0;
        const altitude = maplibregl.MercatorCoordinate.fromLngLat(this.map.getCenter(), fogAltitude - centerElevation).z;
        const center = this.map.getCenter();
        const west = center.lng - 25, east = center.lng + 25;
        const south = Math.max(-85, center.lat - 20), north = Math.min(85, center.lat + 20);
        const bounds = [[west,south], [east,south], [west,north], [east,north]].map(([lng, lat]) => maplibregl.MercatorCoordinate.fromLngLat([lng, lat]));
        const vertices = new Float32Array(bounds.flatMap((p) => [p.x, p.y, altitude]));
        gl.useProgram(this.program);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
        const position = gl.getAttribLocation(this.program, 'a_pos');
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.program, 'u_matrix'), false, matrix);
        gl.uniform1f(gl.getUniformLocation(this.program, 'u_opacity'), settings.opacity / 100);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(false);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.depthMask(true);
      },
      onRemove(mapInstance, gl) {
        gl.deleteBuffer(this.buffer); gl.deleteProgram(this.program);
        gl.deleteShader(this.vertexShader); gl.deleteShader(this.fragmentShader);
      }
    };
  }

  function setupMap() {
    if (!window.maplibregl) {
      $('#map-loading').hidden = true;
      $('#map-error').hidden = false;
      return;
    }
    try {
      map = new maplibregl.Map({
        container: 'map',
        style: {
          version: 8,
          sources: {
            satellite: { type: 'raster', tiles: ['https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/jpeg'], tileSize: 256, maxzoom: 18, attribution: 'Photographies aériennes © IGN, Géoplateforme' },
            terrain: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 15, encoding: 'terrarium', attribution: 'Relief : Mapzen / AWS, Copernicus EU-DEM, USGS et NOAA · <a href="credits.html">Crédits</a>' }
          },
          layers: [{ id: 'satellite', type: 'raster', source: 'satellite', paint: {'raster-fade-duration': 150} }]
        },
        center: selected.center, zoom: selected.zoom, pitch: selected.pitch, bearing: selected.bearing,
        padding: paddingForViewport(), maxPitch: 75, minZoom: 3.5, maxZoom: 16,
        antialias: true, attributionControl: false
      });
      map.addControl(new maplibregl.AttributionControl({compact: true}), 'bottom-right');
      map.on('load', () => {
        try {
          map.setTerrain({source: 'terrain', exaggeration: 1});
          map.addLayer(createFogLayer());
          peaks.forEach(([name, altitude, lng, lat]) => {
            const element = document.createElement('button');
            element.className = 'peak';
            element.type = 'button';
            element.setAttribute('aria-label', `${name}, ${formatAltitude(altitude)} mètres`);
            const triangle = document.createElement('span'); triangle.className = 'peak-marker';
            const label = document.createElement('span'); label.className = 'peak-label'; label.textContent = name;
            const elevation = document.createElement('span'); elevation.className = 'peak-altitude'; elevation.textContent = `${formatAltitude(altitude)} m`;
            const tag = document.createElement('span'); tag.className = 'peak-tag'; tag.append(label, elevation);
            element.append(tag, triangle);
            element.addEventListener('click', (event) => {
              event.stopPropagation();
              if (currentPopup) currentPopup.remove();
              const content = document.createElement('div');
              const title = document.createElement('div'); title.className = 'popup-title'; title.textContent = name;
              const alt = document.createElement('div'); alt.className = 'popup-alt'; alt.textContent = `Altitude indicative : ${formatAltitude(altitude)} m`;
              const note = document.createElement('div'); note.className = 'popup-note'; note.textContent = 'Au-dessus du sommet simulé du brouillard.';
              content.append(title, alt, note);
              currentPopup = new maplibregl.Popup({offset: 18}).setLngLat([lng,lat]).setDOMContent(content).addTo(map);
            });
            const marker = new maplibregl.Marker({element, anchor: 'bottom'}).setLngLat([lng,lat]).addTo(map);
            markerList.push({element, altitude, marker, coordinates: [lng,lat]});
          });
          mapReady = true;
          $('#map-loading').hidden = true;
          $('#map-error').hidden = true;
          updateScenario();
        } catch (error) {
          console.error('Erreur de relief :', error);
          $('#map-loading').hidden = true;
          $('#map-error').hidden = false;
        }
      });
      map.on('move', updateMarkers);
      map.on('pitchend', () => updatePitchButton(map.getPitch()));
      map.on('error', (event) => console.warn('Chargement de la carte :', event.error));
      setTimeout(() => { if (!mapReady) { $('#map-loading').hidden = true; $('#map-error').hidden = false; } }, 25000);
    } catch (error) {
      console.error('Impossible de créer la carte :', error);
      $('#map-loading').hidden = true;
      $('#map-error').hidden = false;
    }
  }

  const normalize = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function makePlaceOption(place) {
    const button = document.createElement('button'); button.className = 'place-option'; button.type = 'button';
    const icon = document.createElement('span'); icon.className = 'option-icon'; icon.innerHTML = '<svg aria-hidden="true"><use href="#i-mountain"/></svg>';
    const copy = document.createElement('span'); copy.className = 'option-copy';
    const name = document.createElement('strong'); name.textContent = place.name;
    if (favorites.some(saved => saved.id === place.id)) { const star = document.createElement('span'); star.className = 'saved-label'; star.textContent = '★'; name.append(star); }
    const subtitle = document.createElement('small'); subtitle.textContent = place.subtitle;
    copy.append(name, subtitle);
    const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); arrow.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS('http://www.w3.org/2000/svg', 'use'); use.setAttribute('href', '#i-chevron'); arrow.append(use);
    button.append(icon, copy, arrow);
    button.addEventListener('click', () => { placesDialog.close(); moveTo(place); });
    return button;
  }
  function showPlaces(list, heading, note) {
    $('#results-heading').textContent = heading;
    const container = $('#place-results'); container.replaceChildren(...list.map(makePlaceOption));
    $('#search-note').textContent = note;
  }
  function fogForCoordinates(lng, lat) {
    if (lng > 5.6 && lat > 44 && lat < 47) return 1400;
    if (lat < 43.5 && lng < 3.5) return 1200;
    return 400;
  }
  async function searchPlaces(query, version) {
    const allLocal = [...favorites, ...places.filter(place => !favorites.some(saved => saved.id === place.id))];
    const matching = allLocal.filter(place => normalize(`${place.name} ${place.subtitle}`).includes(normalize(query)));
    if (query.length < 3) {
      showPlaces(query ? matching : places, query ? 'LIEUX SUGGÉRÉS' : 'NOS LIEUX À EXPLORER', 'Recherchez aussi une commune partout en France.');
      return;
    }
    if (searchAbort) searchAbort.abort();
    searchAbort = new AbortController();
    showPlaces(matching, 'RECHERCHE EN FRANCE', 'Recherche des communes…');
    try {
      const response = await fetch(`https://data.geopf.fr/geocodage/search/?q=${encodeURIComponent(query)}&type=municipality&limit=5`, {signal: searchAbort.signal});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (version !== queryVersion) return;
      const results = (data.features || []).filter(item => item.geometry?.coordinates && item.properties?.city).map(item => {
        const [lng, lat] = item.geometry.coordinates;
        return {id: `search-${item.properties.id}`, name: item.properties.city, subtitle: item.properties.context || item.properties.label, center: [lng,lat], zoom: 10.5, pitch: 55, bearing: -20, fog: fogForCoordinates(lng,lat)};
      });
      const unique = results.filter(result => !matching.some(place => normalize(place.name) === normalize(result.name)));
      const all = [...matching, ...unique];
      showPlaces(all, 'RÉSULTATS EN FRANCE', all.length ? 'Communes : Base Adresse Nationale.' : 'Aucun résultat. Essayez un autre nom.');
    } catch (error) {
      if (error.name === 'AbortError' || version !== queryVersion) return;
      showPlaces(matching, 'LIEUX SUGGÉRÉS', 'La recherche de communes est indisponible. Réessayez ou choisissez un lieu suggéré.');
    }
  }

  $('#open-places').addEventListener('click', () => {
    clearTimeout(searchTimer); queryVersion++;
    if (searchAbort) searchAbort.abort();
    $('#place-search').value = '';
    const unsaved = places.filter(place => !favorites.some(saved => saved.id === place.id));
    showPlaces([...favorites, ...unsaved], favorites.length ? 'FAVORIS EN PREMIER · AUTRES LIEUX' : 'NOS LIEUX À EXPLORER', favorites.length ? 'Vos favoris sont conservés sur cet appareil.' : 'Recherchez aussi une commune partout en France.');
    placesDialog.showModal();
  });
  $('#place-search').addEventListener('input', (event) => {
    clearTimeout(searchTimer); queryVersion++;
    if (searchAbort) searchAbort.abort();
    const query = event.target.value.trim();
    const version = queryVersion;
    searchTimer = setTimeout(() => searchPlaces(query, version), query.length >= 3 ? 650 : 0);
  });
  const settingsDialog = $('#settings-dialog');
  $('#open-settings').addEventListener('click', () => settingsDialog.showModal());
  $('#fog-opacity').addEventListener('input', event => { settings.opacity = Number(event.target.value); updateSettings(true); });
  $('#show-peaks').addEventListener('change', event => { settings.showPeaks = event.target.checked; updateSettings(true); });
  $('#reduce-motion').addEventListener('change', event => { settings.reduceMotion = event.target.checked; updateSettings(true); });
  $('#reset-settings').addEventListener('click', () => { settings = {...defaults}; updateSettings(true); });
  const installDialog = $('#install-dialog');
  $('#install-link').addEventListener('click', () => installDialog.showModal());
  $('#save-place').addEventListener('click', toggleFavorite);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); installPrompt = event; $('#native-install').hidden = false;
  });
  $('#native-install').addEventListener('click', async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null; $('#native-install').hidden = true;
  });
  window.addEventListener('appinstalled', () => { installPrompt = null; $('#native-install').hidden = true; });
  $('#about-badge').addEventListener('click', () => aboutDialog.showModal());
  $('#about-link').addEventListener('click', () => aboutDialog.showModal());
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.close).close()));
  [placesDialog, aboutDialog, installDialog, settingsDialog].forEach(dialog => dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); }));
  $('#zoom-in').addEventListener('click', () => map?.zoomIn());
  $('#zoom-out').addEventListener('click', () => map?.zoomOut());
  $('#reset-view').addEventListener('click', () => { if (map) map.flyTo({center:selected.center, zoom:selected.zoom, pitch:selected.pitch, bearing:selected.bearing, duration: settings.reduceMotion ? 0 : 1200}); });
  $('#toggle-pitch').addEventListener('click', () => { if (map) map.easeTo({pitch:map.getPitch() > 20 ? 0 : 58, duration:settings.reduceMotion ? 0 : 600}); });
  hour.addEventListener('input', updateScenario);
  window.addEventListener('resize', refreshPadding);
  if (document.fonts) document.fonts.ready.then(refreshPadding);
  function updateConnectivity() {
    $('#offline-banner').hidden = navigator.onLine;
    if (!navigator.onLine) $('#map-loading').hidden = true;
  }
  window.addEventListener('online', updateConnectivity);
  window.addEventListener('offline', updateConnectivity);
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Mode hors connexion indisponible :', error)));
  }
  setupMap();
  updateSettings();
  updateFavoriteButton();
  updateConnectivity();
  updateScenario();
})();
