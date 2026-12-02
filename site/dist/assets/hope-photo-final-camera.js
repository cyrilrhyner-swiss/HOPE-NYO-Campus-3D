/* Updated provisional comparison cameras. The earlier photo records and user
   calibrations remain the source for Original and for personal saves. */
(function (root) {
 'use strict';
 const pilots = root.hopePhotoFitPilots;
 if (!pilots) return;
 const updates = {
  b: {
   photoSha256: '16119c4ebc196998f3812db165649132c162dfa28659bb9e0d552b98aa8b4ccf',
   pose: {
    eye: [8.638879, 1.400687, 6.65], yaw: -2.10421254, el: -0.07843265,
    fovDeg: 74.566919, rollDeg: 0.05903743
   },
   notes: 'Provisional Block B entrance view fitted to the roof, apron and RT01. The full tank is visible. End-wall, canopy and stair proportions still differ.'
  },
  oct26_office_tank: {
   photoSha256: 'ebd03b483ac24446e65895051df0b70318aa29f205d61a437194a1ab97347c98',
   pose: {
    eye: [50.277713, 1.949342, 37.696379], yaw: -1.67117169, el: -0.17260338,
    fovDeg: 103.05289748, rollDeg: 0.33907123
   },
   notes: 'Provisional Block A office view adjusted to the pier, window, roof edge and RT03. The plinth height and remaining eave differences still need physical references.'
  }
 };
 for (const [key, update] of Object.entries(updates)) {
  const pilot = pilots[key];
  if (pilot?.reviewed !== true || pilot.photoSha256 !== update.photoSha256) continue;
  pilots[key] = {
   ...pilot,
   candidatePose: { ...pilot.candidatePose, ...update.pose },
   notes: update.notes
  };
 }
})(typeof globalThis !== 'undefined' ? globalThis : this);
