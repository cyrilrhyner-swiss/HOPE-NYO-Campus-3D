/* Current document links. Keep this catalog separate from the model controls. */
(function () {
  'use strict';
  const documentName = 'HOPE_NYO_School_Extension_2027';
  const files = Object.freeze({
    en: { language: 'en', name: 'source-omitted.html', size: 403 },
    de: { language: 'de', name: 'source-omitted.html', size: 403 },
    fr: { language: 'fr', name: 'source-omitted.html', size: 403 },
    es: { language: 'es', name: 'source-omitted.html', size: 403 }
  });
  function currentFile() {
    return files[window.hopeLanguage?.get()] || files.en;
  }
  function fileHref(page) {
    return 'documents/' + currentFile().name + (page ? '#page=' + page : '');
  }
  function fileSizeLabel() {
    const { language, size } = currentFile();
    return new Intl.NumberFormat(language, {
      style: 'unit', unit: 'megabyte', unitDisplay: 'short', maximumFractionDigits: 1
    }).format(size / 1000000);
  }
  function syncDocumentLinks() {
    const { language, name } = currentFile();
    for (const link of document.querySelectorAll('a[data-hope-project-pdf]')) {
      link.setAttribute('href', fileHref(link.dataset.hopeProjectPdf));
      link.hreflang = language;
      if (link.hasAttribute('download')) link.download = name;
    }
    for (const size of document.querySelectorAll('[data-hope-project-pdf-size]')) {
      size.textContent = fileSizeLabel();
    }
  }
  const sections = [
    { id: 'campus', title: 'Campus and classroom proposal', page: 5, code: 'A-001B' },
    { id: 'outdoor', title: 'TC LTD Rwanda extension idea', page: 6, code: 'A-001C–E', endPage: 8, note: 'Separate proposal. HOPE will not finance these additions.' },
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
    return Object.freeze({ ...section, get href() { return fileHref(section.page); } });
  });
  const sourceRecords = [
    { title: 'Earlier R12 coordination dossier', status: 'Earlier reference', href: 'documents/source-omitted.html' },
    { title: 'Original V2 architecture DXF', status: 'Original source', href: 'documents/source-omitted.html' },
    { title: 'Original 3D CAD', status: 'Original source', href: 'documents/source-omitted.html' },
    { title: 'V7 rollback archive', status: 'Historical backup', href: 'documents/source-omitted.html' }
  ].map(Object.freeze);
  window.HOPEDocuments = Object.freeze({
    title: 'School extension project PDF',
    get href() { return fileHref(); },
    get language() { return currentFile().language; },
    get downloadName() { return currentFile().name; },
    revision: '11 November 2026',
    revisionISO: '2026-11-11',
    pages: 26,
    get sizeBytes() { return currentFile().size; },
    get sizeLabel() { return fileSizeLabel(); },
    description: 'Campus plans, classroom drawings and the separate TC LTD Rwanda extension idea.',
    note: 'The outdoor proposal is separate from HOPE funding. Technical sheets retain their stated issue dates.',
    sections: Object.freeze(sections),
    sourceRecords: Object.freeze(sourceRecords)
  });
  window.hopeLanguage?.subscribe?.(syncDocumentLinks);
}());
