/* Prévisions par modèle : elles ne contiennent pas le sommet du brouillard. */
(function (root) {
  'use strict';
  const VARIABLES = ['weather_code', 'visibility', 'cloud_cover', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', 'is_day', 'direct_normal_irradiance'];
  function urlFor(place) {
    const [lon, lat] = place.weatherCenter || place.center;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new Error('Coordonnées invalides');
    const params = new URLSearchParams({latitude:String(lat), longitude:String(lon), hourly:VARIABLES.join(','), current:'is_day', forecast_days:'2', timezone:'auto', timeformat:'unixtime'});
    if (Number.isFinite(place.elevation)) params.set('elevation', String(place.elevation));
    return `https://api.open-meteo.com/v1/forecast?${params}`;
  }
  function parse(data) {
    if (!data || !data.hourly || !Array.isArray(data.hourly.time) || !Number.isFinite(data.current?.time) || typeof data.timezone !== 'string') throw new Error('Réponse météo incomplète');
    try { new Intl.DateTimeFormat('fr-FR', {timeZone:data.timezone}); }
    catch (_) { throw new Error('Fuseau horaire météo invalide'); }
    const {hourly} = data;
    const start = hourly.time.findIndex(time => Number.isFinite(time) && time <= data.current.time && time + 3600 > data.current.time);
    if (start < 0) throw new Error('Heure météo introuvable');
    const hours = hourly.time.slice(start, start + 24).map((time, offset) => {
      const entry = {time};
      for (const key of VARIABLES) entry[key] = Number.isFinite(hourly[key]?.[start + offset]) ? hourly[key][start + offset] : null;
      return entry;
    });
    if (!hours.length || !hours.every(hour => Number.isFinite(hour.time))) throw new Error('Prévisions horaires indisponibles');
    return {hours, timezone: data.timezone, fetchedAt:Date.now(), gridLatitude:data.latitude, gridLongitude:data.longitude};
  }
  function assess(hour) {
    if (!hour) return {fog:'Données indisponibles', sky:'Ensoleillement inconnu', detail:'Réessayez plus tard', icon:'cloud', kind:'cloudy'};
    let fog;
    if (hour.weather_code === 45 || hour.weather_code === 48) fog = 'Brouillard prévu ici';
    else if (hour.visibility !== null && hour.visibility < 1000) fog = 'Visibilité faible prévue';
    else if (hour.weather_code === null || hour.visibility === null) fog = 'Brouillard : donnée incomplète';
    else fog = 'Brouillard non signalé ici';
    const mid = hour.cloud_cover_mid, high = hour.cloud_cover_high;
    const detail = mid === null || high === null ? 'Nuages en altitude non renseignés' : `Nuages moyens ${Math.round(mid)} % · hauts ${Math.round(high)} %`;
    if (hour.is_day === 0) return {fog, sky:'Nuit au lieu sélectionné', detail, icon:'moon', kind:'night'};
    if (hour.is_day !== 1) return {fog, sky:'Jour ou nuit : donnée indisponible', detail, icon:'cloud', kind:'cloudy'};
    // Cloud cover and solar radiation are forecasts at the selected model grid
    // cell, not a guarantee of sunlight at the summit or above a fog layer.
    if (mid === null || high === null) return {fog, sky:'Soleil incertain ici', detail, icon:'cloud', kind:'cloudy'};
    if (mid >= 50 || high >= 50) return {fog, sky:'Nuages en altitude prévus', detail, icon:'cloud', kind:'cloudy'};
    if (hour.weather_code === 45 || hour.weather_code === 48 || (hour.visibility !== null && hour.visibility < 1000)) return {fog, sky:'Soleil incertain ici', detail, icon:'cloud', kind:'cloudy'};
    if (hour.cloud_cover !== null && hour.cloud_cover <= 35 && hour.direct_normal_irradiance !== null && hour.direct_normal_irradiance >= 100) return {fog, sky:'Éclaircies possibles ici', detail, icon:'sun', kind:'day'};
    return {fog, sky:'Soleil incertain ici', detail, icon:'cloud', kind:'cloudy'};
  }
  root.WeatherForecast = {urlFor, parse, assess, VARIABLES};
})(typeof window === 'undefined' ? globalThis : window);
