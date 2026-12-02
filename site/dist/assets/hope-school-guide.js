/* Searchable guide based on public project information and model functions. */
(function (root) {
  'use strict';
  const labels = {
  "en": {
    "title": "School guide",
    "intro": "Explore the school, the plans and how the model works.",
    "search": "Search questions and topics",
    "placeholder": "Try classrooms, donations or ventilation",
    "close": "Close school guide",
    "clear": "Clear search",
    "all": "All topics",
    "project": "HOPE & the school",
    "construction": "Construction",
    "explore": "Using the model",
    "empty": "No matching topic. Try a shorter search or choose All topics.",
    "results": "{count} topics",
    "source": "Project information",
    "error": "This view could not open. Close the guide and choose it from the menu.",
    "viewExtension": "View the planned classrooms",
    "viewSupport": "Explore quantities and costs",
    "viewConstruction": "Open construction sequence",
    "viewPhotos": "Compare with original photos",
    "viewTour": "Start school tour",
    "viewAir": "Explore ventilation",
    "viewWater": "Explore rainwater",
    "viewSun": "Explore sunlight",
    "viewShare": "Share this view",
    "website": "Visit HOPE’s website"
  },
  "de": {
    "title": "Schulführer",
    "intro": "Entdecke die Schule, die Planung und die Funktionen des Modells.",
    "search": "Fragen und Themen suchen",
    "placeholder": "Zum Beispiel Klassenzimmer, Spenden oder Lüftung",
    "close": "Schulführer schliessen",
    "clear": "Suche löschen",
    "all": "Alle Themen",
    "project": "HOPE und die Schule",
    "construction": "Bauprojekt",
    "explore": "Modell nutzen",
    "empty": "Kein passendes Thema. Versuche einen kürzeren Suchbegriff oder wähle Alle Themen.",
    "results": "{count} Themen",
    "source": "Projektinformationen",
    "error": "Die Ansicht konnte nicht geöffnet werden. Wähle sie im Menü aus.",
    "viewExtension": "Geplante Klassenzimmer ansehen",
    "viewSupport": "Mengen und Kosten ansehen",
    "viewConstruction": "Bauablauf öffnen",
    "viewPhotos": "Mit Originalfotos vergleichen",
    "viewTour": "Schulrundgang starten",
    "viewAir": "Lüftung erkunden",
    "viewWater": "Regenwasser erkunden",
    "viewSun": "Sonnenlicht erkunden",
    "viewShare": "Ansicht teilen",
    "website": "Zur HOPE-Website"
  },
  "fr": {
    "title": "Guide de l’école",
    "intro": "Découvrez l’école, le projet et les fonctions du modèle.",
    "search": "Rechercher une question ou un thème",
    "placeholder": "Par exemple classes, dons ou ventilation",
    "close": "Fermer le guide",
    "clear": "Effacer la recherche",
    "all": "Tous les thèmes",
    "project": "HOPE et l’école",
    "construction": "Construction",
    "explore": "Utiliser le modèle",
    "empty": "Aucun thème trouvé. Essayez un terme plus court ou choisissez Tous les thèmes.",
    "results": "{count} thèmes",
    "source": "Informations sur le projet",
    "error": "Cette vue n’a pas pu s’ouvrir. Sélectionnez-la dans le menu.",
    "viewExtension": "Voir les futures salles de classe",
    "viewSupport": "Explorer les quantités et les coûts",
    "viewConstruction": "Ouvrir les étapes de construction",
    "viewPhotos": "Comparer avec les photos originales",
    "viewTour": "Commencer la visite",
    "viewAir": "Explorer la ventilation",
    "viewWater": "Explorer la collecte d’eau",
    "viewSun": "Explorer l’ensoleillement",
    "viewShare": "Partager cette vue",
    "website": "Visiter le site de HOPE"
  },
  "es": {
    "title": "Guía de la escuela",
    "intro": "Explora la escuela, el proyecto y las funciones del modelo.",
    "search": "Buscar preguntas y temas",
    "placeholder": "Por ejemplo aulas, donaciones o ventilación",
    "close": "Cerrar la guía",
    "clear": "Borrar búsqueda",
    "all": "Todos los temas",
    "project": "HOPE y la escuela",
    "construction": "Construcción",
    "explore": "Usar el modelo",
    "empty": "No se encontró ningún tema. Prueba una búsqueda más corta o elige Todos los temas.",
    "results": "{count} temas",
    "source": "Información del proyecto",
    "error": "No se pudo abrir esta vista. Selecciónala en el menú.",
    "viewExtension": "Ver las aulas previstas",
    "viewSupport": "Explorar cantidades y costes",
    "viewConstruction": "Abrir la secuencia de construcción",
    "viewPhotos": "Comparar con las fotos originales",
    "viewTour": "Iniciar la visita",
    "viewAir": "Explorar la ventilación",
    "viewWater": "Explorar el agua de lluvia",
    "viewSun": "Explorar la luz solar",
    "viewShare": "Compartir esta vista",
    "website": "Visitar el sitio web de HOPE"
  }
};
  const topics = [
  {
    "id": "school",
    "category": "project",
    "action": "tour",
    "cta": "viewTour",
    "text": {
      "en": {
        "question": "Where is the school?",
        "answer": "The existing NYO school is in Ngarama, Gatsibo District, Rwanda. HOPE is a Swiss nonprofit working with its local partner NYO on the school’s development.",
        "keywords": "location address rwanda ngarama existing children"
      },
      "de": {
        "question": "Wo liegt die Schule?",
        "answer": "Die bestehende NYO-Schule liegt in Ngarama im Distrikt Gatsibo in Ruanda. HOPE ist ein Schweizer Verein und unterstützt die Entwicklung der Schule mit der lokalen Partnerorganisation NYO.",
        "keywords": "Ort Adresse Ruanda Ngarama Bestand Kinder"
      },
      "fr": {
        "question": "Où se trouve l’école ?",
        "answer": "L’école NYO se trouve à Ngarama, dans le district de Gatsibo, au Rwanda. HOPE est une association suisse qui accompagne le développement de l’école avec son partenaire local NYO.",
        "keywords": "lieu adresse rwanda ngarama existant enfants"
      },
      "es": {
        "question": "¿Dónde está la escuela?",
        "answer": "La escuela NYO está en Ngarama, distrito de Gatsibo, Ruanda. HOPE es una asociación suiza que apoya el desarrollo de la escuela junto con su organización socia local, NYO.",
        "keywords": "ubicación dirección ruanda ngarama existente niños"
      }
    }
  },
  {
    "id": "extension",
    "category": "project",
    "action": "extension",
    "cta": "viewExtension",
    "text": {
      "en": {
        "question": "What is HOPE planning to build?",
        "answer": "The current extension design provides three classrooms with 23 double desks each. At 46 places per room, this gives 138 additional pupil places. The model lets you compare the existing school and the proposed extension from the same viewpoint.",
        "keywords": "classrooms capacity 138 46 23 desks extension plan"
      },
      "de": {
        "question": "Was möchte HOPE bauen?",
        "answer": "Der aktuelle Entwurf sieht drei Klassenzimmer mit je 23 Doppelpulten vor. Mit 46 Plätzen pro Raum ergeben sich 138 zusätzliche Schulplätze. Im Modell kannst du die bestehende Schule und den geplanten Neubau aus derselben Perspektive vergleichen.",
        "keywords": "Klassenzimmer Kapazität 138 46 23 Pulte Neubau Planung"
      },
      "fr": {
        "question": "Que prévoit de construire HOPE ?",
        "answer": "Le projet prévoit trois salles de classe avec 23 tables doubles chacune, soit 46 places par salle et 138 places supplémentaires. Le modèle permet de comparer l’école actuelle et l’extension prévue depuis le même point de vue.",
        "keywords": "classes capacité 138 46 23 tables extension projet"
      },
      "es": {
        "question": "¿Qué planea construir HOPE?",
        "answer": "El diseño actual contempla tres aulas con 23 pupitres dobles cada una. Son 46 plazas por aula y 138 plazas adicionales. El modelo permite comparar la escuela actual y la ampliación prevista desde el mismo punto de vista.",
        "keywords": "aulas capacidad 138 46 23 pupitres ampliación proyecto"
      }
    }
  },
  {
    "id": "donations",
    "category": "project",
    "action": "website",
    "cta": "website",
    "text": {
      "en": {
        "question": "How does HOPE use donations?",
        "answer": "Cyril Rhyner personally covers HOPE’s administrative costs. Donations go entirely to HOPE’s projects. The official HOPE website provides the donation options and information about the organisation.",
        "keywords": "donate donation charity administration zero 0% funding sponsor"
      },
      "de": {
        "question": "Wie verwendet HOPE die Spenden?",
        "answer": "Cyril Rhyner übernimmt die Verwaltungskosten von HOPE persönlich. Spenden fliessen vollständig in die Projekte von HOPE. Auf der offiziellen Website findest du die Spendenmöglichkeiten und Informationen zum Verein.",
        "keywords": "Spenden Spende Verein Verwaltung Null 0% Finanzierung Sponsor"
      },
      "fr": {
        "question": "Comment HOPE utilise-t-elle les dons ?",
        "answer": "Cyril Rhyner prend personnellement en charge les frais administratifs de HOPE. Les dons sont entièrement consacrés aux projets de l’association. Le site officiel présente les moyens de faire un don et l’organisation.",
        "keywords": "don dons association administration zéro 0% financement mécène"
      },
      "es": {
        "question": "¿Cómo utiliza HOPE las donaciones?",
        "answer": "Cyril Rhyner cubre personalmente los gastos administrativos de HOPE. Las donaciones se destinan íntegramente a los proyectos de la asociación. El sitio oficial explica las opciones para donar y presenta la organización.",
        "keywords": "donar donación asociación administración cero 0% financiación patrocinio"
      }
    }
  },
  {
    "id": "costs",
    "category": "construction",
    "action": "support",
    "cta": "viewSupport",
    "text": {
      "en": {
        "question": "Can I see the quantities and costs?",
        "answer": "The project explorer shows sourced planning values for desks, teacher furniture, roof drainage and selected installations. The F01 overall budget basis is dated 8 November 2026. Individual item rates come from the original BOQ. Each item shows its source and the delivery or installation scope that still needs confirmation.",
        "keywords": "price cost budget boq materials quantity desk furniture gutter money"
      },
      "de": {
        "question": "Kann ich Mengen und Kosten sehen?",
        "answer": "Die Projektansicht zeigt belegte Planungswerte für Pulte, Lehrermöbel, Dachentwässerung und ausgewählte Installationen. Die F01-Gesamtbudgetbasis stammt vom 8. November 2026. Einzelpreise stammen aus der ursprünglichen Baukostenliste. Bei jedem Posten findest du die Quelle und den noch zu bestätigenden Liefer- und Montageumfang.",
        "keywords": "Preis Kosten Budget BOQ Material Mengen Pult Möbel Rinne Geld"
      },
      "fr": {
        "question": "Peut-on voir les quantités et les coûts ?",
        "answer": "L’explorateur présente des valeurs de planification sourcées pour les tables, le mobilier enseignant, les gouttières et certaines installations. Le budget global F01 est daté du 8 novembre 2026. Les prix unitaires proviennent du devis quantitatif initial. Chaque poste indique sa source ainsi que les éléments de livraison et de pose à confirmer.",
        "keywords": "prix coût budget BOQ matériaux quantité table mobilier gouttière argent"
      },
      "es": {
        "question": "¿Puedo ver las cantidades y los costes?",
        "answer": "El explorador muestra valores de planificación documentados para pupitres, mobiliario docente, canalones y algunas instalaciones. El presupuesto global F01 tiene fecha del 8 de noviembre de 2026. Los precios unitarios proceden del presupuesto inicial. Cada partida indica su fuente y los aspectos de entrega e instalación pendientes de confirmar.",
        "keywords": "precio coste costo presupuesto BOQ materiales cantidad pupitre mobiliario canalón dinero"
      }
    }
  },
  {
    "id": "construction",
    "category": "construction",
    "action": "construction",
    "cta": "viewConstruction",
    "text": {
      "en": {
        "question": "How are the classrooms built?",
        "answer": "Use the construction sequence to move from setting out and foundations through walls, roofing, services and furniture. Drag the slider, select a phase or play the sequence. This is a conceptual construction animation. Actual site observations are entered separately in the construction diary.",
        "keywords": "timeline sequence stages phases build foundation roof walls play pause"
      },
      "de": {
        "question": "Wie entstehen die Klassenzimmer?",
        "answer": "Im Bauablauf gehst du von der Absteckung und den Fundamenten über Wände und Dach bis zu Installationen und Möbeln. Verschiebe den Regler, wähle eine Phase oder spiele die Abfolge ab. Die Animation zeigt den konzeptionellen Bauablauf. Tatsächliche Beobachtungen vor Ort werden im Bautagebuch erfasst.",
        "keywords": "Bauablauf Zeitplan Phasen Bauen Fundament Dach Wände Abspielen Pause"
      },
      "fr": {
        "question": "Quelles sont les étapes de construction ?",
        "answer": "La séquence va de l’implantation et des fondations aux murs, à la toiture, aux installations et au mobilier. Déplacez le curseur, choisissez une phase ou lancez la lecture. L’animation illustre les étapes prévues. Les observations réelles du chantier sont saisies dans le journal de construction.",
        "keywords": "séquence étapes phases chantier fondations toit murs lecture pause"
      },
      "es": {
        "question": "¿Cómo se construyen las aulas?",
        "answer": "La secuencia recorre el replanteo y los cimientos, los muros, la cubierta, las instalaciones y el mobiliario. Arrastra el control, selecciona una fase o inicia la reproducción. La animación representa la secuencia conceptual. Las observaciones reales de la obra se registran en el diario de construcción.",
        "keywords": "secuencia etapas fases obra cimientos techo muros reproducir pausa"
      }
    }
  },
  {
    "id": "diary",
    "category": "construction",
    "action": "construction",
    "cta": "viewConstruction",
    "text": {
      "en": {
        "question": "How can I record construction progress?",
        "answer": "Open the construction sequence and record a milestone with its date, status and a photo filename, report or measurement reference. Saved observations appear in the diary on this device. Download the record to keep a copy or import it on another device.",
        "keywords": "diary progress record date photos report evidence save import export"
      },
      "de": {
        "question": "Wie erfasse ich den Baufortschritt?",
        "answer": "Öffne den Bauablauf und erfasse einen Meilenstein mit Datum, Status und einem Verweis auf ein Foto, einen Bericht oder eine Messung. Die gespeicherten Beobachtungen erscheinen im Bautagebuch auf diesem Gerät. Lade die Datei herunter, um eine Kopie zu sichern oder sie auf einem anderen Gerät zu importieren.",
        "keywords": "Bautagebuch Fortschritt Datum Fotos Bericht Nachweis speichern Import Export"
      },
      "fr": {
        "question": "Comment consigner l’avancement du chantier ?",
        "answer": "Ouvrez la séquence de construction et enregistrez un jalon avec sa date, son statut et une référence de photo, de rapport ou de mesure. Les observations enregistrées figurent dans le journal de cet appareil. Téléchargez le fichier pour le conserver ou l’importer sur un autre appareil.",
        "keywords": "journal avancement date photos rapport justificatif enregistrer importer exporter"
      },
      "es": {
        "question": "¿Cómo puedo registrar el progreso de la obra?",
        "answer": "Abre la secuencia de construcción y registra un hito con fecha, estado y una referencia a una foto, un informe o una medición. Las observaciones guardadas aparecen en el diario de este dispositivo. Descarga el registro para conservar una copia o importarlo en otro dispositivo.",
        "keywords": "diario progreso fecha fotos informe evidencia guardar importar exportar"
      }
    }
  },
  {
    "id": "air",
    "category": "explore",
    "action": "airflow",
    "cta": "viewAir",
    "text": {
      "en": {
        "question": "Can I explore classroom ventilation?",
        "answer": "The ventilation simulation shows how the model responds to different window and door openings, occupancy and activity. Follow the CO₂ reading over time and compare scenarios. These are model estimates based on its displayed assumptions.",
        "keywords": "air ventilation co2 windows doors pupils breath"
      },
      "de": {
        "question": "Kann ich die Klassenraumlüftung erkunden?",
        "answer": "Die Lüftungssimulation zeigt, wie das Modell auf Fenster- und Türöffnungen, Belegung und Aktivität reagiert. Beobachte den CO₂-Verlauf und vergleiche verschiedene Szenarien. Die Werte sind Modellschätzungen auf Grundlage der angezeigten Annahmen.",
        "keywords": "Luft Lüftung CO2 Fenster Türen Belegung"
      },
      "fr": {
        "question": "Peut-on explorer la ventilation des classes ?",
        "answer": "La simulation montre l’effet des ouvertures de fenêtres et de portes, de l’occupation et de l’activité. Suivez le CO₂ au fil du temps et comparez les scénarios. Les résultats sont des estimations fondées sur les hypothèses affichées.",
        "keywords": "air ventilation co2 fenêtres portes occupation"
      },
      "es": {
        "question": "¿Puedo explorar la ventilación del aula?",
        "answer": "La simulación muestra el efecto de abrir ventanas y puertas, de la ocupación y de la actividad. Sigue el nivel de CO₂ a lo largo del tiempo y compara escenarios. Los valores son estimaciones basadas en las hipótesis indicadas.",
        "keywords": "aire ventilación co2 ventanas puertas ocupación"
      }
    }
  },
  {
    "id": "water",
    "category": "explore",
    "action": "rain",
    "cta": "viewWater",
    "text": {
      "en": {
        "question": "How is rainwater collected?",
        "answer": "The model connects roof collection areas, gutters, downpipes and water tanks. In the rainwater simulation you can explore storage, consumption and overflow under different rainfall assumptions. Use its controls to inspect the proposed system.",
        "keywords": "rain water tanks gutters drainage overflow storage"
      },
      "de": {
        "question": "Wie wird Regenwasser gesammelt?",
        "answer": "Das Modell verbindet Dachflächen, Rinnen, Fallrohre und Wassertanks. In der Regenwassersimulation kannst du Speicherung, Verbrauch und Überlauf unter verschiedenen Regenannahmen erkunden. Mit den Bedienelementen untersuchst du das geplante System.",
        "keywords": "Regen Wasser Tanks Rinnen Entwässerung Überlauf Speicher"
      },
      "fr": {
        "question": "Comment l’eau de pluie est-elle récupérée ?",
        "answer": "Le modèle relie les surfaces de toiture, les gouttières, les descentes et les réservoirs. La simulation permet d’explorer le stockage, la consommation et le trop-plein selon différentes hypothèses de pluie. Les commandes donnent accès au système prévu.",
        "keywords": "pluie eau réservoirs gouttières drainage trop-plein stockage"
      },
      "es": {
        "question": "¿Cómo se recoge el agua de lluvia?",
        "answer": "El modelo conecta las cubiertas, los canalones, las bajantes y los depósitos. La simulación permite explorar el almacenamiento, el consumo y el desbordamiento con distintas hipótesis de lluvia. Usa los controles para examinar el sistema previsto.",
        "keywords": "lluvia agua depósitos canalones drenaje desbordamiento almacenamiento"
      }
    }
  },
  {
    "id": "sun",
    "category": "explore",
    "action": "sun",
    "cta": "viewSun",
    "text": {
      "en": {
        "question": "Can I see sunlight and shadows?",
        "answer": "Change the date and time in the sunlight simulation to explore the sun’s position and the shadows around the classrooms. The model helps you inspect the veranda, roof and openings at different times of day.",
        "keywords": "sun solar daylight shadow light energy"
      },
      "de": {
        "question": "Kann ich Sonne und Schatten untersuchen?",
        "answer": "Ändere Datum und Uhrzeit in der Sonnensimulation, um Sonnenstand und Schatten an den Klassenzimmern zu erkunden. Du kannst Veranda, Dach und Öffnungen zu verschiedenen Tageszeiten untersuchen.",
        "keywords": "Sonne Solar Tageslicht Schatten Licht Energie"
      },
      "fr": {
        "question": "Peut-on voir le soleil et les ombres ?",
        "answer": "Changez la date et l’heure dans la simulation pour observer la position du soleil et les ombres autour des classes. Le modèle permet d’examiner la véranda, la toiture et les ouvertures à différentes heures.",
        "keywords": "soleil solaire lumière ombre énergie"
      },
      "es": {
        "question": "¿Puedo ver la luz solar y las sombras?",
        "answer": "Cambia la fecha y la hora en la simulación para observar la posición del sol y las sombras alrededor de las aulas. El modelo permite examinar la veranda, la cubierta y las aberturas a distintas horas.",
        "keywords": "sol solar luz sombra energía"
      }
    }
  },
  {
    "id": "photos",
    "category": "explore",
    "action": "photos",
    "cta": "viewPhotos",
    "text": {
      "en": {
        "question": "How accurate is the model?",
        "answer": "The existing campus is modelled using project plans and original photographs. Photo comparison lets you check individual views against their references. Each view carries its review status, and some positions and dimensions await field measurements.",
        "keywords": "photos accuracy evidence original reference compare camera"
      },
      "de": {
        "question": "Wie genau ist das Modell?",
        "answer": "Der bestehende Campus wurde anhand von Plänen und Originalfotos modelliert. Im Fotovergleich kannst du einzelne Ansichten mit ihren Referenzen abgleichen. Jede Ansicht zeigt ihren Prüfstatus. Für einige Positionen und Masse sind noch Kontrollmessungen vor Ort nötig.",
        "keywords": "Fotos Genauigkeit Original Referenz Vergleich Kamera"
      },
      "fr": {
        "question": "Quelle est la précision du modèle ?",
        "answer": "Le campus existant est modélisé à partir de plans et de photos originales. La comparaison photo permet de confronter chaque vue à sa référence et indique son statut de vérification. Certaines positions et dimensions attendent des mesures sur place.",
        "keywords": "photos précision original référence comparaison caméra"
      },
      "es": {
        "question": "¿Qué precisión tiene el modelo?",
        "answer": "El campus existente se ha modelado a partir de planos y fotografías originales. La comparación fotográfica permite contrastar cada vista con su referencia e indica su estado de revisión. Algunas posiciones y dimensiones requieren mediciones sobre el terreno.",
        "keywords": "fotos precisión original referencia comparación cámara"
      }
    }
  },
  {
    "id": "tour",
    "category": "explore",
    "action": "tour",
    "cta": "viewTour",
    "text": {
      "en": {
        "question": "Where should I start exploring?",
        "answer": "Start the school tour to visit the existing classrooms, facilities and planned extension. You can pause at a stop, look around and return to the tour. Use Explore for direct access to campus views and reference photos.",
        "keywords": "tour explore visit controls navigation move walk"
      },
      "de": {
        "question": "Wie beginne ich die Besichtigung?",
        "answer": "Starte den Schulrundgang durch die bestehenden Klassenzimmer, die Infrastruktur und den geplanten Neubau. Du kannst an einer Station pausieren, dich umsehen und zum Rundgang zurückkehren. Über Erkunden erreichst du einzelne Ansichten und Referenzfotos direkt.",
        "keywords": "Rundgang Erkunden Besichtigung Bedienung Navigation Gehen"
      },
      "fr": {
        "question": "Par où commencer la visite ?",
        "answer": "Lancez la visite pour découvrir les classes existantes, les installations et l’extension prévue. Vous pouvez faire une pause, regarder autour de vous et reprendre la visite. Le menu Explorer donne accès aux vues et aux photos de référence.",
        "keywords": "visite explorer commandes navigation marcher"
      },
      "es": {
        "question": "¿Por dónde empiezo la visita?",
        "answer": "Inicia la visita para descubrir las aulas existentes, las instalaciones y la ampliación prevista. Puedes hacer una pausa, mirar alrededor y volver a la visita. El menú Explorar da acceso directo a las vistas y a las fotos de referencia.",
        "keywords": "visita explorar controles navegación caminar"
      }
    }
  },
  {
    "id": "share",
    "category": "explore",
    "action": "share",
    "cta": "viewShare",
    "text": {
      "en": {
        "question": "Can I share a particular view?",
        "answer": "Use Share this view to create a link to the current model view. You can also share the project overview, which summarises the planned classrooms and HOPE’s donation policy and can be printed.",
        "keywords": "share link send print pdf view"
      },
      "de": {
        "question": "Kann ich eine bestimmte Ansicht teilen?",
        "answer": "Mit Ansicht teilen erstellst du einen Link zur aktuellen Modellansicht. Du kannst auch die druckbare Projektübersicht teilen. Sie fasst die geplanten Klassenzimmer und die Spendenregelung von HOPE zusammen.",
        "keywords": "teilen Link senden drucken PDF Ansicht"
      },
      "fr": {
        "question": "Peut-on partager une vue précise ?",
        "answer": "Utilisez Partager cette vue pour créer un lien vers la vue actuelle du modèle. Vous pouvez aussi partager la présentation du projet, qui résume l’extension et l’utilisation des dons et peut être imprimée.",
        "keywords": "partager lien envoyer imprimer PDF vue"
      },
      "es": {
        "question": "¿Puedo compartir una vista concreta?",
        "answer": "Usa Compartir esta vista para crear un enlace a la vista actual del modelo. También puedes compartir la presentación del proyecto, que resume la ampliación y el uso de las donaciones y se puede imprimir.",
        "keywords": "compartir enlace enviar imprimir PDF vista"
      }
    }
  }
];
  const normalize = value => String(value || '').replace(/[₀-₉]/g, digit => String(digit.charCodeAt(0) - 0x2080)).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const commonWords = new Set('a an the is are can i how what where do does to of for and in my on this with it about wie was wo ich die der das den des ein eine und zu mit im von que est les des une un le la du de et je ou quel quelle como que donde el la los las un una y mi puedo por para del'.split(' '));
  function search(query = '', language = 'en', category = 'all') {
    const lang = Object.hasOwn(labels, language) ? language : 'en';
    const terms = normalize(query).split(/[^a-z0-9]+/).filter(term => term.length > 1 && !commonWords.has(term)).slice(0, 15);
    return topics.filter(topic => category === 'all' || topic.category === category).map(topic => {
      const content = topic.text[lang], question = normalize(content.question), body = normalize(content.answer + ' ' + content.keywords);
      const score = terms.reduce((total, term) => total + (question.includes(term) ? 3 : body.includes(term) ? 1 : 0), 0);
      return {...topic, ...content, score};
    }).filter(topic => !terms.length || topic.score > 0).sort((a, b) => b.score - a.score);
  }
  root.HopeSchoolGuideData = Object.freeze({search, topicIds: Object.freeze(topics.map(topic => topic.id))});
  const doc = root.document;
  if (!doc || root.hopeSchoolGuide) return;
  let panel, query = '', category = 'all', returnFocus, openTopic = '', intent = 0;
  const language = () => Object.hasOwn(labels, root.hopeLanguage?.get()) ? root.hopeLanguage.get() : 'en';
  const t = key => labels[language()][key];
  const el = id => doc.getElementById(id);
  function mount() {
    if (panel) return;
    panel = doc.createElement('section');
    panel.id = 'hopeSchoolGuidePanel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-labelledby', 'hopeSchoolGuideTitle');
    panel.setAttribute('translate', 'no');
    panel.innerHTML = '<header><h2 id="hopeSchoolGuideTitle"></h2><button type="button" id="hopeSchoolGuideClose">×</button></header><p id="hopeSchoolGuideIntro"></p><label for="hopeSchoolGuideSearch" id="hopeSchoolGuideSearchLabel"></label><div class="hope-guide-search"><input id="hopeSchoolGuideSearch" type="search" maxlength="140" autocomplete="off"><button type="button" id="hopeSchoolGuideClear"></button></div><div class="hope-guide-categories" id="hopeSchoolGuideCategories"></div><p class="hope-guide-count" id="hopeSchoolGuideCount" role="status"></p><p id="hopeSchoolGuideError" role="alert" hidden></p><div id="hopeSchoolGuideResults"></div>';
    doc.body.appendChild(panel);
    el('hopeSchoolGuideClose').addEventListener('click', () => close(true));
    el('hopeSchoolGuideSearch').addEventListener('input', event => {query = event.target.value; openTopic = ''; renderResults();});
    el('hopeSchoolGuideClear').addEventListener('click', () => {
      query = ''; category = 'all'; el('hopeSchoolGuideSearch').value = ''; render(); el('hopeSchoolGuideSearch').focus();
    });
    for (const name of ['all', 'project', 'construction', 'explore']) {
      const button = doc.createElement('button');
      button.type = 'button'; button.dataset.guideCategory = name;
      button.addEventListener('click', () => {category = name; render();});
      el('hopeSchoolGuideCategories').appendChild(button);
    }
    for (const type of ['keydown', 'keyup']) panel.addEventListener(type, event => event.stopPropagation());
    root.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || panel.hidden) return;
      event.preventDefault(); event.stopImmediatePropagation(); close(true);
    }, true);
    root.hopeLanguage?.subscribe(() => {if (panel && !panel.hidden) render();});
  }
  function renderResults() {
    const results = el('hopeSchoolGuideResults');
    const expanded = new Set(Array.from(results.querySelectorAll('details[open]')).map(node => node.dataset.topic));
    if (openTopic) expanded.add(openTopic);
    results.replaceChildren();
    const found = search(query, language(), category);
    el('hopeSchoolGuideCount').textContent = t('results').replace('{count}', found.length);
    el('hopeSchoolGuideClear').hidden = !query && category === 'all';
    if (!found.length) {
      const message = doc.createElement('p'); message.className = 'hope-guide-empty'; message.textContent = t('empty'); results.appendChild(message);
    }
    for (const topic of found) {
      const article = doc.createElement('details'); article.dataset.topic = topic.id;
      article.open = expanded.has(topic.id);
      const heading = doc.createElement('summary'); heading.textContent = topic.question;
      const answer = doc.createElement('p'); answer.textContent = topic.answer;
      const actions = doc.createElement('div'); actions.className = 'hope-guide-actions';
      const source = doc.createElement('a'); source.textContent = t('source');
      source.href = root.hopeLanguage?.linkForLanguage('project.html') || 'project.html';
      const action = doc.createElement(topic.action === 'website' ? 'a' : 'button');
      action.textContent = t(topic.cta);
      if (topic.action === 'website') {
        action.href = 'https://www.hopeducation.org/'; action.target = '_blank'; action.rel = 'noopener noreferrer';
      } else {
        action.type = 'button'; action.addEventListener('click', () => navigate(topic.action));
      }
      actions.append(action, source); article.append(heading, answer, actions); results.appendChild(article);
    }
  }
  function render() {
    panel.lang = language() === 'de' ? 'de-CH' : language();
    el('hopeSchoolGuideTitle').textContent = t('title');
    el('hopeSchoolGuideIntro').textContent = t('intro');
    el('hopeSchoolGuideClose').setAttribute('aria-label', t('close'));
    el('hopeSchoolGuideSearchLabel').textContent = t('search');
    el('hopeSchoolGuideSearch').placeholder = t('placeholder');
    el('hopeSchoolGuideClear').textContent = t('clear');
    el('hopeSchoolGuideCategories').querySelectorAll('button').forEach(button => {
      button.textContent = t(button.dataset.guideCategory);
      button.setAttribute('aria-pressed', String(button.dataset.guideCategory === category));
    });
    renderResults();
  }
  function releaseScene() {
    root.hopeProgressiveLoading?.cancelPending?.();
    root.hopeConstructionIntro?.skip();
    root.hopeSchoolTour?.stop();
    root.HOPEGuidedVisit?.stop({restore:false});
    root.HOPESimpleViewer?.closePanel();
    for (const key of ['hopeSupportSchool', 'hopeConstructionControls', 'hopeEvacuation', 'hopeAirflowCO2', 'hopeLivingSchool', 'hopeSunSimulation']) root[key]?.close?.();
    root.hopeSimulationToolbar?.close?.();
    root.HOPEBuildingInfo?.hide();
  }
  function open(topicId) {
    mount(); intent++; returnFocus = doc.activeElement;
    root.hopeProgressiveLoading?.cancelPending?.();
    root.HOPESimpleViewer?.closePanel();
    root.hopeConstructionIntro?.skip();
    openTopic = topics.some(topic => topic.id === topicId) ? topicId : '';
    if (openTopic) {query = ''; category = 'all'; el('hopeSchoolGuideSearch').value = '';}
    panel.hidden = false; el('hopeSchoolGuideError').hidden = true; render();
    if (openTopic) {
      const item = Array.from(el('hopeSchoolGuideResults').children).find(node => node.dataset.topic === openTopic);
      item?.querySelector('summary')?.focus();
    } else el('hopeSchoolGuideSearch').focus({preventScroll:true});
  }
  function close(focus = false) {
    intent++;
    if (!panel) return;
    panel.hidden = true;
    if (focus) {
      const target = returnFocus?.isConnected && returnFocus.getClientRects?.().length ? returnFocus : doc.querySelector('#hopeSimpleToolbar [data-panel="more"]');
      target?.focus({preventScroll:true});
    }
  }
  function navigate(action) {
    close(); releaseScene(); const current = ++intent;
    try {
      if (action === 'extension') {root.HOPESimpleViewer?.project('hope'); return;}
      if (action === 'tour') {root.hopeSchoolTour?.start({autoplay:false}); return;}
      if (action === 'support') {root.hopeProgressiveLoading.openExpansion(() => current === intent); return;}
      if (action === 'photos') {
        root.hopeProgressiveLoading.requestAction('Opening photo comparison', () => {
          if (current === intent) root.hopePhotoReview.openGallery();
        }, 'photos');
        return;
      }
      if (action === 'share') {
        root.hopeProgressiveLoading.requestAction('Preparing Share view', () => {
          if (current === intent) el('hopeShareView')?.click();
        });
        return;
      }
      root.hopeProgressiveLoading.openSimulation(action, () => current === intent);
    } catch {
      if (current !== intent) return;
      open(); el('hopeSchoolGuideError').textContent = t('error'); el('hopeSchoolGuideError').hidden = false;
    }
  }
  root.hopeSchoolGuide = Object.freeze({open, close, search, get:() => ({open:!!panel && !panel.hidden, query, category, language:language()})});
})(typeof window === 'undefined' ? globalThis : window);
