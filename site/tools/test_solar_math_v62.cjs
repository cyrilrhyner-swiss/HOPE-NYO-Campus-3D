'use strict';
// Fixed reference values evaluated with NOAA's official main.js retrieved 2026-10-31.
// https://gml.noaa.gov/grad/solcalc/main.js ; 16 civil-time samples, Ngarama town proxy.
const assert = require('node:assert/strict');
const solar = require('../dist/assets/hope-solar-math.js');
const fs = require('node:fs'), vm = require('node:vm');
const fixed = [
  {
    "date": "2026-03-20",
    "minutes": 480,
    "apparentAltitude": 28.386117600743752,
    "azimuth": 89.33018627871476,
    "sunrise": 363.21894134912856,
    "sunset": 1089.7520498184667
  },
  {
    "date": "2026-03-20",
    "minutes": 720,
    "apparentAltitude": 87.81353047606663,
    "azimuth": 47.989247106740294,
    "sunrise": 363.21894134912856,
    "sunset": 1089.7520498184667
  },
  {
    "date": "2026-03-20",
    "minutes": 900,
    "apparentAltitude": 46.609563064952695,
    "azimuth": 271.5897206300126,
    "sunrise": 363.21894134912856,
    "sunset": 1089.7520498184667
  },
  {
    "date": "2026-03-20",
    "minutes": 1020,
    "apparentAltitude": 16.656052378432534,
    "azimuth": 270.4656655247135,
    "sunrise": 363.21894134912856,
    "sunset": 1089.7520498184667
  },
  {
    "date": "2026-06-21",
    "minutes": 480,
    "apparentAltitude": 26.46077400724868,
    "azimuth": 62.76110510327486,
    "sunrise": 359.8300723826976,
    "sunset": 1081.862459412337
  },
  {
    "date": "2026-06-21",
    "minutes": 720,
    "apparentAltitude": 65.02855302134432,
    "azimuth": 0.4596106121203718,
    "sunrise": 359.8300723826976,
    "sunset": 1081.862459412337
  },
  {
    "date": "2026-06-21",
    "minutes": 900,
    "apparentAltitude": 39.83402459711204,
    "azimuth": 302.71290456960514,
    "sunrise": 359.8300723826976,
    "sunset": 1081.862459412337
  },
  {
    "date": "2026-06-21",
    "minutes": 1020,
    "apparentAltitude": 13.3717200344296,
    "azimuth": 294.5338153170494,
    "sunrise": 359.8300723826976,
    "sunset": 1081.862459412337
  },
  {
    "date": "2026-09-22",
    "minutes": 480,
    "apparentAltitude": 32.036108522515704,
    "azimuth": 88.68960296060116,
    "sunrise": 348.60197056470435,
    "sunset": 1075.0403931261617
  },
  {
    "date": "2026-09-22",
    "minutes": 720,
    "apparentAltitude": 87.2936569134626,
    "azimuth": 310.817335568598,
    "sunrise": 348.60197056470435,
    "sunset": 1075.0403931261617
  },
  {
    "date": "2026-09-22",
    "minutes": 900,
    "apparentAltitude": 42.93229453378766,
    "azimuth": 271.67959040230005,
    "sunrise": 348.60197056470435,
    "sunset": 1075.0403931261617
  },
  {
    "date": "2026-09-22",
    "minutes": 1020,
    "apparentAltitude": 12.993632978624817,
    "azimuth": 270.5059702474057,
    "sunrise": 348.60197056470435,
    "sunset": 1075.0403931261617
  },
  {
    "date": "2026-12-21",
    "minutes": 480,
    "apparentAltitude": 28.692318153470794,
    "azimuth": 116.02372891016816,
    "sunrise": 350.6442089153891,
    "sunset": 1083.5054559881066
  },
  {
    "date": "2026-12-21",
    "minutes": 720,
    "apparentAltitude": 68.09798061695189,
    "azimuth": 181.79789753803527,
    "sunrise": 350.6442089153891,
    "sunset": 1083.5054559881066
  },
  {
    "date": "2026-12-21",
    "minutes": 900,
    "apparentAltitude": 40.6412571847733,
    "azimuth": 239.9233373279429,
    "sunrise": 350.6442089153891,
    "sunset": 1083.5054559881066
  },
  {
    "date": "2026-12-21",
    "minutes": 1020,
    "apparentAltitude": 13.782967961461665,
    "azimuth": 246.23321874800735,
    "sunrise": 350.6442089153891,
    "sunset": 1083.5054559881066
  }
];
const base = { latitude: -1.54, longitude: 30.24, timeZone: 2 };
for (const f of fixed) {
  const p = solar.position({ ...base, date: f.date, minutes: f.minutes });
  assert(Math.abs(p.apparentAltitude - f.apparentAltitude) < 0.00001, 'NOAA apparent altitude ' + f.date + ' ' + f.minutes);
  assert(Math.abs(p.azimuth - f.azimuth) < 0.00001, 'NOAA azimuth ' + f.date + ' ' + f.minutes);
  assert(Math.abs(p.sunrise - f.sunrise) < 0.001, 'NOAA sunrise');
  assert(Math.abs(p.sunset - f.sunset) < 0.001, 'NOAA sunset');
  assert(p.sunrise < p.solarNoon && p.solarNoon < p.sunset);
}
// The same UTC instant represented in different civil zones.
const rw = solar.position({ ...base, date: '2026-07-13', minutes: 480 });
const utc = solar.position({ ...base, date: '2026-07-13', minutes: 360, timeZone: 0 });
assert(Math.abs(rw.altitude - utc.altitude) < 1e-10);
assert(Math.abs(rw.azimuth - utc.azimuth) < 1e-10);
assert(Math.abs(rw.sunrise - utc.sunrise - 120) < 1e-10);
// Near-equatorial June sun is north at midday; December sun is south.
const june = solar.position({ ...base, date: '2026-06-21', minutes: 720 });
const dec = solar.position({ ...base, date: '2026-12-21', minutes: 720 });
assert(june.azimuth < 2 && june.altitude > 64 && june.altitude < 66);
assert(dec.azimuth > 180 && dec.azimuth < 183 && dec.altitude > 67 && dec.altitude < 69);
assert(dec.sunset - dec.sunrise > june.sunset - june.sunrise);
for (const minutes of [0, 60, 1380, 1440]) {
  const p = solar.position({ ...base, date: '2026-06-21', minutes });
  assert(p.altitude < 0 && !p.isDaylight);
  for (const field of ['altitude', 'apparentAltitude', 'azimuth', 'sunrise', 'sunset']) assert(Number.isFinite(p[field]));
}
const midnight = solar.position({ ...base, date:'2026-06-21', minutes:1440 });
const next = solar.position({ ...base, date:'2026-06-22', minutes:0 });
assert(Math.abs(midnight.altitude-next.altitude)<1e-10);
assert(Math.abs(midnight.azimuth-next.azimuth)<1e-10);
// Explicit polar events avoid NaN slider bounds.
for (const latitude of [90, -90, 80, -80]) for(const date of ['2026-06-21','2026-12-21']) {
  const p = solar.position({ ...base, date, minutes:720, latitude });
  assert(Number.isFinite(p.altitude) && Number.isFinite(p.azimuth));
  assert(p.polarDay || p.polarNight);
  assert.equal(p.sunrise, null); assert.equal(p.sunset, null);
}
for (const date of ['2026-02-29', '1900-02-29', '2026-04-31', '2026-13-01', '2026-00-01', '2026-01-00', '99-01-01', '1899-01-01', '2101-01-01', 'bad']) {
  assert.throws(() => solar.position({ ...base, date, minutes:720 }), RangeError);
}
for (const date of ['2000-02-29', '2028-02-29', '1900-01-01', '2100-12-31']) assert(Number.isFinite(solar.position({ ...base, date, minutes:720 }).altitude));
for (const [field, values] of Object.entries({ minutes:[-1,1441,NaN,Infinity,'720'], latitude:[-91,91,NaN], longitude:[-181,181], timeZone:[-15,15,undefined] })) {
  for (const value of values) assert.throws(() => solar.position({ ...base, date:'2026-06-21', minutes:720, [field]:value }), RangeError);
}
assert.throws(() => solar.position(null), RangeError);
// Browser global without CommonJS.
const browser={window:{}};vm.createContext(browser);vm.runInContext(fs.readFileSync(require.resolve('../dist/assets/hope-solar-math.js'),'utf8'),browser);
assert.equal(typeof browser.window.HopeSolarMath.position,'function');
assert.equal(browser.window.HopeSolarMath.position({...base,date:'2026-06-21',minutes:720}).azimuth,june.azimuth);
console.log('PASS solar math: 16 NOAA reference samples, seasonal bearings, sunrise/set, UTC+2 conversion, midnight rollover, polar cases, valid dates/input bounds and browser export.');


// A vertical metre on a horizontal receiver; compass angles increase clockwise.
assert(Math.abs(solar.referenceShadow(45, 90).length - 1) < 1e-10);
assert.equal(solar.referenceShadow(45, 90).bearing, 270);
assert.equal(solar.referenceShadow(45, 270).bearing, 90);
assert.equal(solar.referenceShadow(60, 180).bearing, 0);
assert.equal(solar.referenceShadow(90, 120).bearing, null);
for (const altitude of [0, -0.5, -30, NaN]) assert.equal(solar.referenceShadow(altitude, 0), null);
for (const date of ['2026-03-20','2026-06-21','2026-12-21']) {
  const input = {date, latitude:-1.54, longitude:30.24, timeZone:2};
  const at = minutes => solar.position({...input, minutes});
  const noon = at(720).solarNoon;
  const lengthAt = minutes => solar.referenceShadow(at(minutes).altitude, at(minutes).azimuth).length;
  assert(lengthAt(noon) < lengthAt(480));
  assert(lengthAt(noon) < lengthAt(900));
}
console.log('Reference post: right triangle, true bearing, zenith, horizon and seasonal noon checks passed.');
