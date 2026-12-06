/* HOPE solar geometry. Meeus/NOAA equations; no model orientation assumptions.
 * Reference: https://gml.noaa.gov/grad/solcalc/calcdetails.html
 * Equations: https://gml.noaa.gov/grad/solcalc/main.js
 * Geometric centre altitude is used for directional rendering. Apparent altitude
 * uses NOAA's standard refraction estimate; sunrise/set use a -0.833 degree
 * centre-altitude horizon. Local terrain, clouds and refraction variation are not
 * included. Date/time inputs are explicit local civil time, never browser time.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HopeSolarMath = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrap = (v, size) => ((v % size) + size) % size;
  function numeric(value, name, min, max) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
      throw new RangeError(name + ' must be a finite number from ' + min + ' to ' + max);
    }
    return value;
  }
  function dateParts(date) {
    const m = typeof date === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!m) throw new RangeError('date must be YYYY-MM-DD');
    const year = +m[1], month = +m[2], day = +m[3];
    const ms = Date.UTC(year, month - 1, day), check = new Date(ms);
    if (year < 1900 || year > 2100 || check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
      throw new RangeError('date must be a valid Gregorian date from 1900 to 2100');
    }
    return { year, month, day, jd: ms / 86400000 + 2440587.5 };
  }
  // Solar declination and equation of time evaluated at an actual UTC instant.
  function ephemeris(jd) {
    const t = (jd - 2451545) / 36525;
    const meanLongitude = wrap(280.46646 + t * (36000.76983 + 0.0003032 * t), 360) * RAD;
    const anomaly = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * RAD;
    const eccentricity = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
    const centre = Math.sin(anomaly) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
      Math.sin(2 * anomaly) * (0.019993 - 0.000101 * t) + Math.sin(3 * anomaly) * 0.000289;
    const omega = (125.04 - 1934.136 * t) * RAD;
    const apparentLongitude = meanLongitude + (centre - 0.00569 - 0.00478 * Math.sin(omega)) * RAD;
    const seconds = 21.448 - t * (46.815 + t * (0.00059 - 0.001813 * t));
    const obliquity = (23 + (26 + seconds / 60) / 60 + 0.00256 * Math.cos(omega)) * RAD;
    const declination = Math.asin(Math.sin(obliquity) * Math.sin(apparentLongitude));
    const y = Math.tan(obliquity / 2) ** 2;
    const equationOfTime = 4 * DEG * (y * Math.sin(2 * meanLongitude) - 2 * eccentricity * Math.sin(anomaly) +
      4 * eccentricity * y * Math.sin(anomaly) * Math.cos(2 * meanLongitude) -
      0.5 * y * y * Math.sin(4 * meanLongitude) - 1.25 * eccentricity * eccentricity * Math.sin(2 * anomaly));
    return { declination, equationOfTime };
  }
  function refraction(altitude) {
    if (altitude > 85) return 0;
    const tan = Math.tan(altitude * RAD);
    if (altitude > 5) return (58.1 / tan - 0.07 / tan ** 3 + 0.000086 / tan ** 5) / 3600;
    if (altitude > -0.575) return (1735 + altitude * (-518.2 + altitude * (103.4 + altitude * (-12.79 + altitude * 0.711)))) / 3600;
    return -20.774 / tan / 3600;
  }
  function civilEvents(jd, latitude, longitude, timeZone) {
    const lat = latitude * RAD;
    const utcNoonEstimate = 720 - 4 * longitude;
    let noonUTC = utcNoonEstimate;
    for (let i = 0; i < 3; i++) noonUTC = 720 - 4 * longitude - ephemeris(jd + noonUTC / 1440).equationOfTime;
    const noonEphemeris = ephemeris(jd + noonUTC / 1440);
    function event(rise) {
      let utc = noonUTC + (rise ? -360 : 360);
      for (let i = 0; i < 3; i++) {
        const sun = ephemeris(jd + utc / 1440);
        const cosHour = (Math.cos(90.833 * RAD) - Math.sin(lat) * Math.sin(sun.declination)) /
          (Math.cos(lat) * Math.cos(sun.declination));
        if (cosHour < -1 || cosHour > 1) return null;
        const halfDay = Math.acos(clamp(cosHour, -1, 1)) * DEG * 4;
        utc = 720 - 4 * longitude - sun.equationOfTime + (rise ? -halfDay : halfDay);
      }
      // Minutes relative to the requested local civil date, intentionally not
      // modulo 24 h: extreme longitude/time-zone combinations can cross a date.
      return utc + timeZone * 60;
    }
    const sunrise = event(true), sunset = event(false);
    const cosNoon = (Math.cos(90.833 * RAD) - Math.sin(lat) * Math.sin(noonEphemeris.declination)) /
      (Math.cos(lat) * Math.cos(noonEphemeris.declination));
    return { sunrise, sunset, solarNoon: noonUTC + timeZone * 60,
      polarDay: cosNoon < -1, polarNight: cosNoon > 1 };
  }
  function position(options) {
    if (!options || typeof options !== 'object') throw new RangeError('solar input object required');
    const date = dateParts(options.date);
    const minutes = numeric(options.minutes, 'minutes', 0, 1440);
    const latitude = numeric(options.latitude, 'latitude', -90, 90);
    const longitude = numeric(options.longitude, 'longitude', -180, 180);
    const timeZone = numeric(options.timeZone, 'timeZone', -14, 14);
    const jd = date.jd + (minutes - 60 * timeZone) / 1440;
    const sun = ephemeris(jd);
    const trueSolarMinutes = wrap(minutes + sun.equationOfTime + 4 * longitude - 60 * timeZone, 1440);
    const hourAngle = (trueSolarMinutes / 4 - 180) * RAD;
    const lat = latitude * RAD;
    const sinAltitude = Math.sin(lat) * Math.sin(sun.declination) + Math.cos(lat) * Math.cos(sun.declination) * Math.cos(hourAngle);
    const altitude = Math.asin(clamp(sinAltitude, -1, 1)) * DEG;
    // atan2 remains stable at the poles; azimuth is physically undefined at
    // exact zenith/nadir, where the returned numerical bearing is not useful.
    const azimuth = wrap(Math.atan2(Math.sin(hourAngle), Math.cos(hourAngle) * Math.sin(lat) - Math.tan(sun.declination) * Math.cos(lat)) * DEG + 180, 360);
    const events = civilEvents(date.jd, latitude, longitude, timeZone);
    return Object.assign({ altitude, apparentAltitude: altitude + refraction(altitude), azimuth,
      azimuthDefined: Math.abs(Math.cos(altitude * RAD)) > 1e-8,
      declination: sun.declination * DEG, equationOfTime: sun.equationOfTime,
      hourAngle: hourAngle * DEG, isDaylight: altitude > -0.833,
      date: options.date, minutes, latitude, longitude, timeZone,
      method: 'NOAA/Meeus solar geometry; level horizon; standard sunrise refraction' }, events);
  }
  // A vertical reference metre on a level surface, using the geometric solar centre.
  function referenceShadow(altitude, azimuth) {
    if (!Number.isFinite(altitude) || !Number.isFinite(azimuth) || altitude <= 0 || altitude > 90) return null;
    const length = 1 / Math.tan(altitude * RAD);
    return { length, bearing: length < 0.005 ? null : wrap(azimuth + 180, 360) };
  }
  return Object.freeze({ position, referenceShadow, version: '1.0.0', source: 'https://gml.noaa.gov/grad/solcalc/calcdetails.html' });
});
