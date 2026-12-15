import { zipSync, strToU8 } from 'fflate'
const xml = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/[\x00-\x08\x0b-\x1f]/g, '')
export function saveBlob(data, name, type) {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
const col = (n) => (n < 26 ? String.fromCharCode(n + 65) : col(Math.floor(n / 26) - 1) + col(n % 26))
export async function download(format, title, rows, keys = Object.keys(rows[0])) {
  const matrix = [keys, ...rows.map((r) => keys.map((k) => r[k] ?? ''))],
    file = title.replace(/[^\w-]+/g, '_')
  if (format === 'xlsx') {
    let files = {},
      add = (k, x) => (files[k] = strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + x))
    const ns = 'http://schemas.openxmlformats.org/',
      base = ns + 'spreadsheetml/2006/main',
      rel = ns + 'officeDocument/2006/relationships'
    add(
      '[Content_Types].xml',
      '<Types xmlns="' +
        ns +
        'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    )
    const link = (type, path) =>
      '<Relationships xmlns="' +
      ns +
      'package/2006/relationships"><Relationship Id="rId1" Type="' +
      rel +
      '/' +
      type +
      '" Target="' +
      path +
      '"/></Relationships>'
    add('_rels/.rels', link('officeDocument', 'xl/workbook.xml'))
    add('xl/_rels/workbook.xml.rels', link('worksheet', 'worksheets/sheet1.xml'))
    add(
      'xl/workbook.xml',
      '<workbook xmlns="' +
        base +
        '" xmlns:r="' +
        rel +
        '"><sheets><sheet name="Hotel report" sheetId="1" r:id="rId1"/></sheets></workbook>',
    )
    add(
      'xl/worksheets/sheet1.xml',
      '<worksheet xmlns="' +
        base +
        '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols>' +
        keys
          .map(
            (_, i) =>
              '<col min="' +
              (i + 1) +
              '" max="' +
              (i + 1) +
              '" width="' +
              Math.min(65, Math.max(16, ...matrix.slice(0, 300).map((r) => String(r[i]).length + 3))) +
              '" customWidth="1"/>',
          )
          .join('') +
        '</cols><sheetData>' +
        matrix
          .map(
            (r, j) =>
              '<row r="' +
              (j + 1) +
              '">' +
              r
                .map(
                  (v, i) =>
                    '<c r="' +
                    col(i) +
                    (j + 1) +
                    '" ' +
                    (typeof v === 'number'
                      ? 't="n"><v>' + v + '</v>'
                      : 't="inlineStr"><is><t>' + xml(v) + '</t></is>') +
                    '</c>',
                )
                .join('') +
              '</row>',
          )
          .join('') +
        '</sheetData><autoFilter ref="A1:' +
        col(keys.length - 1) +
        matrix.length +
        '"/></worksheet>',
    )
    return saveBlob(
      zipSync(files),
      file + '.xlsx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )
  }
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib'),
    doc = await PDFDocument.create(),
    font = await doc.embedFont(StandardFonts.Helvetica),
    bold = await doc.embedFont(StandardFonts.HelveticaBold)
  let w = Math.max(840, keys.length * 110 + 64),
    cw = (w - 64) / keys.length,
    pg,
    y
  let txt = (s, x, y, size = 9, b = false) =>
    pg.drawText(String(s).replace(/[^ -~\u00a0-\u00ff]/g, ' '), {
      x,
      y,
      size,
      font: b ? bold : font,
      color: rgb(0.07, 0.22, 0.19),
    })
  function page() {
    pg = doc.addPage([w, 595])
    txt(title, 32, 554, 18, true)
    txt('Page ' + doc.getPageCount(), w - 78, 554)
    y = 513
    pg.drawRectangle({ x: 28, y: y - 7, width: w - 56, height: 23, color: rgb(0.87, 0.95, 0.92) })
    keys.forEach((k, i) => txt(k, 32 + i * cw, y, 9, true))
    y -= 22
  }
  page()
  for (let r of matrix.slice(1)) {
    let split = r.map(
      (v) =>
        String(v)
          .replace(/\s+/g, ' ')
          .match(new RegExp('.{1,' + Math.floor((cw - 8) / 7) + '}', 'g')) || [''],
    )
    let n = Math.max(...split.map((x) => x.length))
    for (let j = 0; j < n; j++) {
      if (y < 30) page()
      split.forEach((lines, i) => txt(lines[j] || '', 32 + i * cw, y))
      y -= 12
    }
    y -= 9
  }
  saveBlob(await doc.save(), file + '.pdf', 'application/pdf')
}
