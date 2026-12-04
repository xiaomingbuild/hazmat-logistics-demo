// Saves generated content as a file on the viewer's computer, and prints one
// element of the page on its own (the rest of the page is hidden while printing).
export function saveFile(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], {type}));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

export const saveCsv = (name, csv) => saveFile(name, csv, 'text/csv;charset=utf-8');
// Word opens an HTML document saved with the .doc extension.
export const saveWord = (name, html) => saveFile(name, html, 'application/msword;charset=utf-8');

export function printElement(el) {
  if (!el) return;
  el.classList.add('print-target');
  document.body.classList.add('is-printing');
  const done = () => {
    el.classList.remove('print-target');
    document.body.classList.remove('is-printing');
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  window.print();
}
