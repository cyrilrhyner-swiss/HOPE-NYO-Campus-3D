/* Updated photo comparison cameras. The earlier photo records and user
   calibrations remain the source for Original and for personal saves. */
(function (root) {
 'use strict';
 const pilots = root.hopePhotoFitPilots;
 if (!pilots) return;
 const updates = {
  oct26_a_corner: {
   photoSha256: '74d97bb11d70440960f6b91522774b233e0aff4f3dac9e3b944882ce24f269f6',
   publishedBaselineUpdatedAt: '2026-11-01T08:48:06.601Z',
   landmarks: {
    points: [
     {label: "W5 upper-left", world: [52.508708, 2.4968438, 12.2981285], photo: [0.495, 0.42875], weight: 1},
     {label: "W5 upper-right", world: [52.508708, 2.4968438, 9.9724001], photo: [0.6275, 0.39875], weight: 1},
     {label: "W5 lower-left", world: [52.508708, 1.0914483, 12.2981285], photo: [0.495, 0.516875], weight: 1},
     {label: "W5 lower-right", world: [52.508708, 1.0914483, 9.9724001], photo: [0.629166667, 0.518125], weight: 1},
     {label: "W4 upper-left", world: [52.508708, 2.4723289, 15.7091303], photo: [0.386666667, 0.46], weight: 1},
     {label: "W4 upper-right", world: [52.508708, 2.4723289, 13.5304193], photo: [0.438333333, 0.44875], weight: 1},
     {label: "W4 lower-left", world: [52.508708, 1.077126, 15.7091303], photo: [0.3875, 0.51625], weight: 1},
     {label: "W4 lower-right", world: [52.508708, 1.077126, 13.5304193], photo: [0.44, 0.519375], weight: 1},
     {label: "Main roof near corner", world: [52.08371, 4.46, 8.55], photo: [0.746666667, 0.04375], weight: 1},
     {label: "Outside corner of lower tread", world: [49.23371, -0.065, 8.3], photo: [0.316666667, 0.855], weight: 1},
     {label: "Tread at foot of upper corner", world: [50.07371, -0.065, 8.85], photo: [0.425, 0.745], weight: 1},
     {label: "Low canopy tip facing bed", world: [49.99871, 2.91, 8.55], photo: [0.331666667, 0.10375], weight: 0.125},
     {label: "Low canopy tip at wall", world: [52.7337, 3.19, 8.55], photo: [0.78, 0.1975], weight: 0.125}
    ],
    holdout: [
     {label: "W3 upper-left", world: [52.508708, 2.4177492, 19.7527828], photo: [0.3225, 0.481875], weight: 1},
     {label: "W3 upper-right", world: [52.508708, 2.4177492, 17.6997776], photo: [0.346666667, 0.475], weight: 1},
     {label: "W3 lower-left", world: [52.508708, 1.0375202, 19.7527828], photo: [0.3225, 0.515625], weight: 1},
     {label: "W3 lower-right", world: [52.508708, 1.0375202, 17.6997776], photo: [0.346666667, 0.515], weight: 1},
     {label: "W2 upper-left", world: [52.508708, 2.4097619, 23.4834747], photo: [0.295833333, 0.48875], weight: 1},
     {label: "W2 upper-right", world: [52.508708, 2.4097619, 21.3646202], photo: [0.3125, 0.484375], weight: 1},
     {label: "W2 lower-left", world: [52.508708, 0.9854908, 23.4834747], photo: [0.295833333, 0.515], weight: 1},
     {label: "W2 lower-right", world: [52.508708, 0.9854908, 21.3646202], photo: [0.3125, 0.51375], weight: 1},
     {label: "Top of upper slab corner", world: [50.07371, 0.035, 8.85], photo: [0.425, 0.69125], weight: 1},
     {label: "Foot of first veranda column", world: [50.27871, 0.034, 9.4], photo: [0.418333333, 0.68], weight: 1},
     {label: "Foot of second veranda column", world: [50.27871, 0.034, 14.152], photo: [0.27, 0.57625], weight: 1},
     {label: "Foot of third veranda column", world: [50.27871, 0.034, 17.4784], photo: [0.241666667, 0.55625], weight: 1},
     {label: "Mint corner at top of dark plinth", world: [52.534, 0.27, 8.987], photo: [0.731666667, 0.61375], weight: 1}
    ]
   },
   pose: {
    eye: [49.08477229, 1.11925229, 6.67505215], yaw: -2.59589161, el: -0.02765811,
    fovDeg: 100.59814636, rollDeg: -1.25372791, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'The blue window frames, roof tip and two veranda levels help locate the camera. The roof outline and the edges of the steps remain approximate.'
  },
  oct26_storage_wide: {
   photoSha256: '13cdd4ce486790e658bc45a05c950b7e52c5a97d2dee5f44ed569df3bac8bbf7',
   publishedBaselineUpdatedAt: '2026-11-01T08:49:56.338Z',
   pose: {
    eye: [46.14000000, 1.99319369, 5.95000000], yaw: -1.60286547, el: 0.02349749,
    fovDeg: 93.47555623, rollDeg: -0.78527334, geometryFrame: 'V33'
   },
   provisional: false,
   notes: 'The courtyard viewpoint clears the foreground trunk while keeping all trees in the model. The passage and collector support align more closely. The tank lid and storage eave still differ from the original.'
  },
  oct26_video_rt02_trees: {
   photoSha256: '23564451a6c452adf6d3db7d856ff81dea41e59e18f9e2bc0d36491da0386da2',
   publishedBaselineUpdatedAt: '2026-11-24T05:33:44.710Z',
   pose: {
    eye: [34.00576350, 1.35249465, 8.21666918], yaw: -1.08416894, el: -0.01448920,
    fovDeg: 35, rollDeg: -0.22453810, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'The original courtyard pan gives a 35° vertical field of view. The suggested camera aligns the foreground tree, the green storage pier and the right side of RT02. A second tree overlaps the left edge of the tank, and the modeled lid sits too high.'
  },
  p_0515_0047: {
   photoSha256: '7cdd934cfcef2c37b818d91fcf8a61f5b582e14570d8a7d9e47f5e22c81a5891',
   pose: {
    eye: [-13.10590291, 1.66925949, 4.82387426], yaw: -1.67559767, el: -0.09859549,
    fovDeg: 36.09351801, rollDeg: 3.42052900, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'Three blue fence posts line up on the right, and a blue doorway appears under the roof on the left. Several stretches of fence and classroom doors fit these landmarks. The camera station is an estimate.'
  },
  p_0515_0075: {
   photoSha256: '4af59387b3297013b632cd186fcd59b018debcd3ac8bb26c559d8de332e2078e',
   pose: { el: -0.01343465 },
   provisional: true,
   notes: 'The woodland margin now crosses the foreground at the height seen in the photo. The broad cut trunk and its low arching branch are also visible in WA0071 and WA0060. The positions of individual trunks are approximate.'
  },
  p_0515_0025: {
   photoSha256: '5864993814f064e43ae50930501f66931047beb99a3461a3d03d3dc2682a968d',
   pose: {
    eye: [-4.75, 1.56350841, 19.4], yaw: -0.60520540, el: -0.02775396,
    fovDeg: 71.99247334, rollDeg: -0.03806198, geometryFrame: 'V33'
   },
   provisional: false,
   notes: 'The two blue roof edges, the shorter veranda canopy and the mint office return identify the woodland face of Block B beyond the maize. The planting and the exact camera station are estimated.'
  },
  p_0515_0058: {
   photoSha256: '7aadac3178121fee174fcfcd57347c182c2a9f94ad9827cd52b0ffca7c0a3773',
   pose: {
    eye: [20.31633776, 2.70279545, -5.55869551], yaw: 2.32948509, el: -0.06136218,
    fovDeg: 41.07931062, rollDeg: 7.12680907, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'The woodland-side pier foot, the top left of the banner and the lower veranda roof line up. From the near blue corner, the high Block B eave runs left in the photo and right in the model.'
  },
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
    eye: [8.6, 1.44674623, 6.2], yaw: -2.17628434, el: -0.04330792,
    fovDeg: 67.36427845, rollDeg: 1.84945892
   },
   provisional: true,
   notes: 'The three entrance steps, recessed window and complete RT01 tank are visible. The apron corner and stair edges sit closer to the photograph. The roof height and canopy proportions remain approximate.'
  },
  p_0518_0053: {
   photoSha256: 'e6173b8f9592eced316c91f1c6de19d06ac5017a0cfa8473b8e0af0353e1598f',
   pose: {yaw: 2.53058866, el: -0.10131327, fovDeg: 32.31042465, rollDeg: -1.60428029},
   notes: pilots.p_0518_0053?.notes
  },
  p_0515_0039: {
   photoSha256: 'bd7c33ef53f42c2b2ddfbbda2dd604cf24079814736f6fa285a97884562d847c',
   pose: {
    eye: [10.28319456, 1.39283636, -14.46443890], yaw: -3.26362163, el: -0.14504151,
    fovDeg: 31.85264785, rollDeg: 0.32212314, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'Both concrete piers and the two distant roof tips line up. The high roof continues beyond the right edge of the photo. Its near corner is visible in the model, and the broad entrance tree appears too far left.'
  },
  p_0515_0043: {
   photoSha256: '5f9656eeaa1660653a81bec91053dfc691a25fa5f62632480f1fd8fabdbe5ea6',
   pose: {
    eye: [10.05058119, 1.35, -16.56211670], yaw: -3.24895622, el: -0.13214914,
    fovDeg: 44.24246830, rollDeg: -1.09738422, geometryFrame: 'V33'
   },
   provisional: true,
   notes: 'The pier feet, timber pole, banner and distant roof identify this road view. The near veranda tip is right of the classroom-side pier in the photo and left of it in the model.'
  },
  p_0518_0040: {
   photoSha256: '85f9e15cd7c5d36f8d53a0478126a3bdf65f2ebfb69a04a856249eb8ff1eaf48',
   pose: {
    eye: [61.64414906831476, 1.5292497684049655, -4.180295076657765],
    yaw: 2.797974145803688, el: -0.07541308607629428, dist: 10.624296123827493,
    fovDeg: 55.08059895863018, rollDeg: 0.6417645126849046, geometryFrame: 'V33'
   },
   notes: 'The frontage, blue door, porch and ramp match the May views WA0040 and WA0042. The dimensions of the concrete approach and the far side pier are estimated from photographs.',
   provisional: false,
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
   provisional: false,
   notes: 'The front shutter, double doorway, canopy and upper roof identify the photographed kitchen frontage. The middle post and the widest blue leaf remain approximate.'
  },
  wa27_0022: {
   photoSha256: 'b6eb4da070adfd4f63f549028f4292990186c53ced83a446d08ac516552be633',
   provisional: true,
   notes: 'The drain edges, floor seam and slope across the far wall support this direction through the kitchen. The blue foreground leaf and the solid door in the far wall still need a shared doorway reference.'
  },
  oct26_garden: {
   photoSha256: '3513c42d579a2a069b58f5a9cd8ce3de60727e7bc7bcf1e069c1ef5227f21b1b',
   pose: { eye: [51, 1.6, 38.25] },
   notes: 'Garden-entry camera restores the sliver of RT03 at the right edge after the model tank moved toward the apron. The path bend and distant toilets retain similar framing.',
   provisional: false
  },
  wa27_0025: {
   photoSha256: '23f96cfae56dc6ca2b2dca9f869bafe1b8b49c5ee61831078c0225356512c35d',
   provisional: true,
   notes: 'The office window and door are visible from this garden viewpoint. The office looks larger than in the original photograph. From farther back, the central toilet obscures the nursery veranda.'
  },
  oct26_office_tank: {
   photoSha256: 'ebd03b483ac24446e65895051df0b70318aa29f205d61a437194a1ab97347c98',
   pose: {
    eye: [50.00286200, 1.90864368, 37.59681880], yaw: -1.69183139, el: -0.17080311,
    fovDeg: 95.10542980, rollDeg: -0.84734672
   },
   provisional: true,
   notes: 'The foot of the green pier, the blue window and both sides of the office doorway now align more closely. The upper roof edge still rises to the right in the model and the tank appears wider than in the photo.'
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
   publishedBaselineUpdatedAt: update.publishedBaselineUpdatedAt,
   provisional: update.provisional ?? pilot.provisional
  };
  if (update.landmarks) {
   // The fit controls score the active set against the currently displayed
   // camera. The stored report and uncertain points belonged to the older fit.
   Object.assign(pilots[key], update.landmarks);
   delete pilots[key].report;
   delete pilots[key].uncertainValidation;
  }
 }
})(typeof globalThis !== 'undefined' ? globalThis : this);
