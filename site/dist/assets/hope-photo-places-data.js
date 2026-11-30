// Each active comparison has one primary place. Tags link related subjects across places.
(function () {
  'use strict';

  function labels(en, de, fr, es) {
    return { en, de, fr, es };
  }

  const blockA = [
    {
      id: 'exterior',
      labels: labels('Facades and veranda', 'Fassaden und Veranda', 'Façades et véranda', 'Fachadas y galería'),
      keys: [
        'oct26_a_overview', 'oct26_a_oblique', 'oct26_a_corner', 'a', 'aRear',
        'p_0518_0024', 'p_0518_0051', 'p_0518_0055', 'p_0518_0066'
      ]
    },
    {
      id: 'classrooms',
      labels: labels('Classrooms', 'Klassenzimmer', 'Salles de classe', 'Aulas'),
      keys: ['oct26_a_baby', 'nursery74', 'nursery76', 'nursery78', 'oct26_a_middle']
    },
    {
      id: 'office',
      labels: labels('Office and tank RT03', 'Büro und Tank RT03', 'Bureau et cuve RT03', 'Oficina y depósito RT03'),
      keys: [
        'office', 'wa27_0005', 'wa27_0025', 'oct26_office_tank',
        'wa27_0028', 'p_0518_0061', 'p_0518_0069'
      ]
    }
  ];
  const blockB = [
    {
      id: 'exterior',
      labels: labels('Facades, veranda and RT01', 'Fassaden, Veranda und RT01', 'Façades, véranda et RT01', 'Fachadas, galería y RT01'),
      keys: [
        'oct26_b_overview', 'oct26_b_oblique', 'b', 'bRear', 'oct26_b_tank',
        'p_0518_0053', 'p_0518_0057', 'p_0515_0056', 'p_0515_0054', 'p_0515_0060'
      ]
    },
    {
      id: 'classrooms',
      labels: labels('Classrooms', 'Klassenzimmer', 'Salles de classe', 'Aulas'),
      keys: ['oct26_b_p1', 'oct26_b_p2', 'oct26_b_p3', 'wa27_0015', 'wa27_0016', 'wa27_0017']
    },
    {
      id: 'teachers',
      labels: labels('Teachers’ room', 'Lehrerzimmer', 'Salle des enseignants', 'Sala de profesores'),
      keys: ['wa27_0006', 'wa27_0007', 'wa27_0009']
    }
  ];

  const places = [
    {
      id: 'courtyard',
      labels: labels('Schoolyard and overviews', 'Schulhof und Überblick', 'Cour et vues d’ensemble', 'Patio y vistas generales'),
      keys: ['treeCourt', 'treeEntry', 'p_0518_0047', 'p_0518_0049', 'p_0518_0059', 'p_0518_0063'],
      sections: []
    },
    {
      id: 'blockA',
      labels: labels('Block A · Nursery and office', 'Block A · Kindergarten und Büro', 'Bloc A · Maternelle et bureau', 'Bloque A · Preescolar y oficina'),
      keys: blockA.flatMap(section => section.keys),
      sections: blockA
    },
    {
      id: 'blockB',
      labels: labels('Block B · Primary school and teachers’ room', 'Block B · Primarschule und Lehrerzimmer', 'Bloc B · Primaire et salle des enseignants', 'Bloque B · Primaria y sala de profesores'),
      keys: blockB.flatMap(section => section.keys),
      sections: blockB
    },
    {
      id: 'kitchen',
      labels: labels('Current kitchen', 'Heutige Küche', 'Cuisine actuelle', 'Cocina actual'),
      keys: [
        'oct26_kitchen', 'wa27_0020', 'wa27_0021', 'wa27_0022', 'wa27_0023',
        'wa27_0024', 'wa27_0026', 'wa27_0027', 'p_0515_0049', 'p_0515_0052'
      ],
      sections: []
    },
    {
      id: 'storage',
      labels: labels('Former kitchen, storeroom and RT02', 'Ehemalige Küche, Lager und RT02', 'Ancienne cuisine, réserve et RT02', 'Antigua cocina, almacén y RT02'),
      keys: [
        'oct26_storage_wide', 'oct26_passage', 'oct26_storage_tank', 'oct26_video_rt02_trees',
        'p_0518_0040', 'p_0518_0042', 'p_0518_0045'
      ],
      sections: []
    },
    {
      id: 'garden',
      labels: labels('Garden and toilets', 'Garten und Toiletten', 'Potager et toilettes', 'Huerto y baños'),
      keys: ['oct26_garden', 'wa27_0031', 'wa27_0029', 'wa27_0030', 't02', 't01'],
      sections: []
    },
    {
      id: 'entrance',
      labels: labels('Entrance, fence and woodland edge', 'Eingang, Zaun und Waldrand', 'Entrée, clôture et lisière du bois', 'Entrada, cerca y borde del bosque'),
      keys: [
        'p_0515_0039', 'p_0515_0043', 'p_0515_0058', 'p_0515_0071', 'p_0515_0075',
        'p_0515_0025', 'p_0515_0029', 'p_0515_0046', 'p_0515_0047'
      ],
      sections: []
    }
  ];

  const tags = [
    { id: 'rt01', labels: labels('RT01', 'RT01', 'RT01', 'RT01'), keys: ['oct26_b_tank', 'p_0518_0053', 'p_0518_0057', 'b'] },
    { id: 'rt02', labels: labels('RT02', 'RT02', 'RT02', 'RT02'), keys: ['oct26_storage_wide', 'oct26_storage_tank', 'oct26_video_rt02_trees', 'p_0518_0059'] },
    { id: 'rt03', labels: labels('RT03', 'RT03', 'RT03', 'RT03'), keys: ['oct26_garden', 'oct26_office_tank', 'wa27_0028', 'p_0518_0061', 'p_0518_0069'] },
    {
      id: 'fence',
      labels: labels('Fence and gate', 'Zaun und Tor', 'Clôture et portail', 'Cerca y portón'),
      keys: [
        'oct26_b_tank', 'wa27_0020', 'wa27_0024', 'wa27_0026', 'wa27_0027', 'wa27_0031',
        'p_0515_0039', 'p_0515_0043', 'p_0515_0047', 'p_0515_0058', 'p_0515_0071', 'p_0515_0075'
      ]
    }
  ];

  // Paired views keep both source keys, so a saved camera or deep link still addresses one photo.
  const pairs = [
    { keys: ['p_0518_0047', 'p_0518_0049'] },
    { keys: ['p_0518_0040', 'p_0518_0042'] },
    { keys: ['nursery76', 'nursery78'] },
    { keys: ['p_0515_0054', 'p_0515_0060'] }
  ];

  window.HopePhotoPlacesData = { places, tags, pairs };
})();
