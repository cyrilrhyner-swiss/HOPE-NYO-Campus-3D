/* Current document links. Keep this catalog separate from the model controls. */
(function () {
  'use strict';
  const pdf = 'documents/source-omitted.html';
  const sections = [
    { id: 'campus', title: 'Campus and classroom proposal', page: 5, code: 'A-001B' },
    { id: 'outdoor', title: 'TC LDT Rwanda extension idea', page: 6, code: 'A-001C–E', endPage: 8, note: 'Separate proposal. HOPE will not finance these additions.' },
    { id: 'overview', title: 'Project overview', page: 11 },
    { id: 'index', title: 'Drawing index', page: 12 },
    { id: 'floor', title: 'Classroom floor plan', page: 13, code: 'A-101' },
    { id: 'sections', title: 'Building sections', page: 14, code: 'A-301' },
    { id: 'furniture', title: 'Classroom furniture', page: 15, code: 'A-102' },
    { id: 'elevations', title: 'Building elevations', page: 16, code: 'A-201' },
    { id: 'roof', title: 'Roof and framing concept', page: 17, code: 'S-101–102', endPage: 18 },
    { id: 'lighting', title: 'Lighting and electrical plans', page: 19, code: 'E-101–201', endPage: 20 },
    { id: 'rainwater', title: 'Rainwater and drainage', page: 21, code: 'D-101–102 / P-101', endPage: 23 },
    { id: 'fire', title: 'Fire escape and access', page: 24, code: 'F-101' },
    { id: 'ramp', title: 'Accessible ramp detail', page: 25, code: 'A-401' }
  ].map(function (section) {
    return Object.freeze(Object.assign({}, section, { href: pdf + '#page=' + section.page }));
  });
  const sourceRecords = [
    { title: 'Earlier R12 coordination dossier', status: 'Earlier reference', href: '#private-source-omitted' },
    { title: 'Original V2 architecture DXF', status: 'Original source', href: '#private-source-omitted' },
    { title: 'Original 3D CAD', status: 'Original source', href: '#private-source-omitted' },
    { title: 'V7 rollback archive', status: 'Historical backup', href: '#private-source-omitted' }
  ].map(Object.freeze);
  window.HOPEDocuments = Object.freeze({
    title: 'School extension project PDF',
    href: pdf,
    downloadName: 'HOPE_NYO_School_Extension_2027.pdf',
    revision: '11 November 2026',
    revisionISO: '2026-11-11',
    pages: 26,
    sizeBytes: 18361734,
    sizeLabel: '18.4 MB',
    description: 'Campus plans, classroom drawings and the separate TC LDT Rwanda extension idea.',
    note: 'The outdoor proposal is separate from HOPE funding. Technical sheets retain their stated issue dates.',
    sections: Object.freeze(sections),
    sourceRecords: Object.freeze(sourceRecords)
  });
}());
