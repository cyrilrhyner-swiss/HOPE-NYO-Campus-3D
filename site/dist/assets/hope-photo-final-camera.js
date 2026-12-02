/* Updated photo comparison cameras. The earlier photo records and user
   calibrations remain the source for Original and for personal saves. */
(function (root) {
 'use strict';
 const pilots = root.hopePhotoFitPilots;
 if (!pilots) return;
 const updates = {
  wa27_0015: {
   photoSha256: '626496bea955bb03dc3466b55c22d4f42387d79d592884dc3f4a3dde54d37f0d',
   pose: {
    eye: [21.20696163, 1.78, 20.82211118], yaw: 2.41429996, el: -0.02371783,
    dist: 8.490010543031888, fovDeg: 89.06659128, rollDeg: -1.21775827, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'The suggested view faces the woodland windows and frames the exit and blackboard more closely. It uses Primary 2 as a representative room. The exact classroom and roof framing remain uncertain.',
   originalRecord: {
    geometryFrame: 'V33',
    photoKey: 'wa27_0015',
    photoSha256: '626496bea955bb03dc3466b55c22d4f42387d79d592884dc3f4a3dde54d37f0d',
    photoTitle: 'Primary classroom · desks and blackboard',
    eye: [15.31090948358112, 1.5782897000733458, 28.00986029834276],
    yaw: -0.7328591468660015, el: 0.0712053149204147, dist: 8.490010543031888,
    fovDeg: 75, rollDeg: 0, notes: '',
    createdAt: '2026-10-28T15:42:42.362Z', updatedAt: '2026-10-28T15:42:42.363Z',
    photoAspect: 4/3, viewport: {width: 1393, height: 1045},
    viewState: {
     roof: true, roofA: true, roofB: true, roofNew: true, trees: true, photo: true,
     furniture: true, tanks: true,
     section: {enabled: false, axis: 'y', value: 2.4, reverse: false, includeSite: false}
    }
   }
  },
  office: {
   photoSha256: 'c75cadc1d9a4678424ff90ac60720b8014062283c892313b92c4d4293d0ff24b',
   pose: {
    eye: [50.85308523,1.62878192,33.95], yaw: -1.98626197, el: -0.25217601,
    dist: 3.9092587349988848, fovDeg: 80.24812736, rollDeg: 7, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'The suggested porch camera keeps the office door and window in view and aligns the wall lamp and sign more closely. The roof and wall junction still differ from the source.',
   originalRecord: {
    photoKey: 'office',
    photoSha256: 'c75cadc1d9a4678424ff90ac60720b8014062283c892313b92c4d4293d0ff24b',
    photoTitle: 'School office · covered porch',
    eye: [47.460029445288484,0.8674974704084789,33.96552849605234],
    yaw: -1.852599999999999, el: -0.2146000000000001, dist: 3.9092587349988848,
    fovDeg: 70, rollDeg: 0, notes: '',
    createdAt: '2026-10-23T07:47:00.769Z',
    updatedAt: '2026-10-23T07:49:58.255Z',
    photoAspect: 1.3371757925072045,
    viewport: { width: 1397, height: 1045 },
    viewState: {
     roof: true, roofA: true, roofB: true, roofNew: true, trees: true, photo: true,
     furniture: true, tanks: true,
     section: { enabled: false, axis: 'y', value: 2.4, reverse: false, includeSite: false }
    }
   }
  },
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
  p_0515_0043: {
   photoSha256: '5f9656eeaa1660653a81bec91053dfc691a25fa5f62632480f1fd8fabdbe5ea6',
   pose: {
    eye: [10.05058119, 1.35, -16.56211670], yaw: -3.24895622, el: -0.13214914,
    fovDeg: 44.24246830, rollDeg: -1.09738422, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'The two concrete piers, fence banner and far Block B roof edges line up more closely. The near roof and mint corner still appear too far left.'
  },
  p_0518_0040: {
   photoSha256: '85f9e15cd7c5d36f8d53a0478126a3bdf65f2ebfb69a04a856249eb8ff1eaf48',
   pose: {
    eye: [61.64414906831476, 1.5292497684049655, -4.180295076657765],
    yaw: 2.797974145803688, el: -0.07541308607629428, dist: 10.624296123827493,
    fovDeg: 55.08059895863018, rollDeg: 0.6417645126849046, geometryFrame: 'V33'
   },
   notes: 'The WA0040 and WA0042 photos show the frontage from nearly the same position. The revised view frames the roof edge and side wall more closely. The side pier, ramp and step still differ from the photo.',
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
  p_0518_0042: {
   photoSha256: '2f4af2040f3cedcf2d928e84779acd469f889db744f49cd1e53ad221b6e303e1',
   pose: {
    eye: [61.61137990, 1.58151412, -4.17807797], yaw: 2.83367721, el: -0.07480581,
    dist: 10.273331645048493, fovDeg: 55.60578059, rollDeg: -2.31407712, geometryFrame: 'V33'
   },
   notes: 'The porch roof, left window and front pier are closer to the photograph. The doorway, right window and far end of the side wall still show offsets.',
   provisional: true,
   originalRecord: {
    photoKey: 'p_0518_0042',
    photoSha256: '2f4af2040f3cedcf2d928e84779acd469f889db744f49cd1e53ad221b6e303e1',
    photoTitle: 'Kitchen frontage / approach · 0518-0042',
    eye: [59.29009997214203, 1.6767537666611325, -4.711266789898869],
    yaw: 2.752629929982323, el: -0.09976760559082014, dist: 10.273331645048493,
    fovDeg: 46, rollDeg: 0, notes: '',
    createdAt: '2026-10-25T19:07:57.377Z', updatedAt: '2026-10-25T19:07:57.378Z',
    photoAspect: 2.1658206429780034, viewport: { width: 374, height: 173 },
    viewState: {
     roof: true, roofA: true, roofB: true, roofNew: true, trees: true, photo: true,
     furniture: true, tanks: true,
     section: { enabled: false, axis: 'y', value: 2.4, reverse: false, includeSite: false }
    }
   }
  },
  p_0518_0045: {
   photoSha256: '5b3dcc759cf7195200a2c4da15d86d7da52ba247d3799315e4875f9101eab04d',
   pose: {
    eye: [61.23025338,1.25,1.0338649], yaw: 2.5993048, el: -0.12189508,
    dist: 6.351453572311879, fovDeg: 72.39906029, rollDeg: -0.0476021, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'The suggested side view brings the former kitchen door, mint band and distant Block A openings closer to the photograph. The central pier, roof and foreground trees remain approximate.'
  },
  wa27_0021: {
   photoSha256: 'ff79e8ce34519ad0b3c63e74b9874f3d674c17f36cd08a10075ceb0f7622ab05',
   pose: {
    eye: [-11.43251662, 1.68018085, 42.53685398], yaw: -1.79473797, el: -0.08781978,
    fovDeg: 82.38830442, rollDeg: 0.21545954, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'The kitchen canopy edge, blue shutter and outer green post align more closely. The upper roof edge and the head of the middle post still differ from the photo.'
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
    eye: [50.05340644, 1.89609930, 37.62963509], yaw: -1.68333905, el: -0.17700280,
    fovDeg: 96.26529462, rollDeg: -1.30468728
   },
   provisional: true,
   notes: 'The office window, doorway and foot of the green corner pier align more closely. The roof slope in the image and the RT03 outline still differ. The view remains provisional.'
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
