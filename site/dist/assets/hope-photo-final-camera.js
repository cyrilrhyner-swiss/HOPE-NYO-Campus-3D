/* Updated photo comparison cameras. The earlier photo records and user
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
  p_0515_0039: {
   photoSha256: 'bd7c33ef53f42c2b2ddfbbda2dd604cf24079814736f6fa285a97884562d847c',
   pose: {
    eye: [10.28319456, 1.39283636, -14.46443890], yaw: -3.26362163, el: -0.14504151,
    fovDeg: 31.85264785, rollDeg: 0.32212314, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'Provisional main entrance view fitted to both concrete piers and two distant roof tips. The near roof corner and flowering tree remain out of alignment.'
  },
  p_0518_0040: {
   photoSha256: '85f9e15cd7c5d36f8d53a0478126a3bdf65f2ebfb69a04a856249eb8ff1eaf48',
   pose: {
    eye: [62.03026386, 1.66792734, -4.46705205], yaw: 2.76122800, el: -0.05752311,
    dist: 10.624296123827493, fovDeg: 51.41943030, rollDeg: 0.71624023, geometryFrame: 'V33'
   },
   notes: 'Provisional storage-frontage view inside the fence. The door and window align more closely; the far roof edge and side pier remain offset.',
   provisional: true,
   originalRecord: {
    photoKey: 'p_0518_0040',
    photoSha256: '85f9e15cd7c5d36f8d53a0478126a3bdf65f2ebfb69a04a856249eb8ff1eaf48',
    photoTitle: 'Kitchen frontage · 0518-0040',
    eye: [58.59780934015345, 1.5304162727750814, -5.500003582485102],
    yaw: 2.8883065367328067, el: -0.11030933532714844, dist: 10.624296123827493,
    fovDeg: 46, rollDeg: 0, notes: '',
    createdAt: '2026-10-25T19:07:20.539Z',
    updatedAt: '2026-10-25T19:07:20.540Z',
    photoAspect: 2.1658206429780034,
    viewport: { width: 374, height: 173 },
    viewState: {
     roof: true, roofA: true, roofB: true, roofNew: true, trees: true, photo: true,
     furniture: true, tanks: true,
     section: { enabled: false, axis: 'y', value: 2.4, reverse: false, includeSite: false }
    }
   }
  },
  oct26_garden: {
   photoSha256: '3513c42d579a2a069b58f5a9cd8ce3de60727e7bc7bcf1e069c1ef5227f21b1b',
   pose: { eye: [51, 1.6, 38.25] },
   notes: 'Garden-entry camera restores the sliver of RT03 at the right edge after the model tank moved toward the apron. The path bend and distant toilets retain similar framing.',
   provisional: false
  },
  oct26_office_tank: {
   photoSha256: 'ebd03b483ac24446e65895051df0b70318aa29f205d61a437194a1ab97347c98',
   pose: {
    eye: [50.10566493, 2.07685466, 37.66706096], yaw: -1.67412543, el: -0.13768539,
    fovDeg: 99.56422939, rollDeg: -0.17422820
   },
   provisional: true,
   notes: 'Provisional Block A office view refined against the window. The door, wall lamp and plinth outline also align more closely. The eave and tank still need physical references.'
  }
 };
 for (const [key, update] of Object.entries(updates)) {
  const pilot = pilots[key] ?? (update.originalRecord && {
   reviewed: true, originalRecord: update.originalRecord, photoSha256: update.originalRecord.photoSha256
  });
  if (pilot?.reviewed !== true || pilot.photoSha256 !== update.photoSha256) continue;
  pilots[key] = {
   ...pilot,
   candidatePose: { ...pilot.candidatePose, ...update.pose },
   notes: update.notes,
   provisional: update.provisional ?? pilot.provisional
  };
 }
})(typeof globalThis !== 'undefined' ? globalThis : this);
