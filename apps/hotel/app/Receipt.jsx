import React, { useState } from 'react'
import { Download } from 'lucide-react'
import { useHotel } from './ui'
import { money, round } from '../hotel/model'
const palm =
  'M3 31V16a14 14 0 0 1 28 0v15M17 31V17M17 17Q10 15 6 22Q8 12 17 17Q24 12 28 22Q24 15 17 17M17 17Q12 10 8 12Q13 7 17 17Q21 7 26 12Q21 10 17 17M17 17Q14 11 17 6Q20 11 17 17M9 31H25'
function content(p) {
  const r = p.receipt,
    cash = (n) =>
      'GHS ' + Number(n || 0).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return {
    r,
    kind: p.amount < 0 ? 'Refund receipt' : 'Payment receipt',
    test: r.sample || p.provider === 'Test',
    contact: [r.branch, r.location].filter(Boolean).join(' · '),
    details: [r.phone, r.email, r.taxId && 'Tax ID ' + r.taxId].filter(Boolean).join('   /   '),
    rows: [
      ['Receipt number', r.number],
      ['Issued (UTC)', r.issued?.replace('T', ' ').slice(0, 16)],
      ['Guest / customer', r.guest],
      ['Booked by', r.bookedBy],
      ['Account', p.target],
      ['Room', r.room],
      ['Stay', r.arrival && r.arrival + ' to ' + r.departure],
      ['Received by', r.cashier],
      ['Method', p.provider || p.method],
      ['Reference', p.reference],
    ].filter(([, v]) => v),
    amounts: [
      ['Account total', cash(r.total)],
      ['Before tax & levy', cash(round(p.amount - (p.taxIncluded || 0)))],
      ['Tax & levy included', cash(p.taxIncluded)],
      [p.amount < 0 ? 'Refunded' : 'Amount paid', cash(Math.abs(p.amount))],
      ['Paid to date', cash(r.collected)],
      ['Balance after transaction', cash(r.balance)],
    ],
  }
}
async function download(p, logo) {
  const { PDFDocument, rgb, StandardFonts } = await import('pdf-lib')
  const pdf = await PDFDocument.create(),
    page = pdf.addPage([595, 842])
  const reg = await pdf.embedFont(StandardFonts.Helvetica),
    bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const ink = rgb(0.07, 0.22, 0.2),
    green = rgb(0.05, 0.35, 0.28),
    sand = rgb(0.97, 0.96, 0.92),
    muted = rgb(0.3, 0.39, 0.38),
    white = rgb(1, 1, 1)
  const { r, kind, test, contact, details, rows, amounts } = content(p)
  pdf.setTitle(kind + ' ' + r.number)
  const box = (x, y, width, height, color) => page.drawRectangle({ x, y, width, height, color })
  function line(val, x, y, size, font = reg, color = ink, width = 490, right = false) {
    let text = String(val).replace(/\s+/g, ' ').trim()
    try {
      let w = font.widthOfTextAtSize(text, size)
      if (w > width) {
        size *= width / w
        w = width
      }
      page.drawText(text, { x: right ? x - w : x, y, font, size, color })
    } catch {
      const cv = document.createElement('canvas'),
        ctx = cv.getContext('2d')
      ctx.font = '54px sans-serif'
      cv.width = Math.ceil(ctx.measureText(text).width) + 6
      cv.height = 84
      ctx.font = '54px sans-serif'
      ctx.fillStyle = '#123832'
      ctx.fillText(text, 0, 61)
      const w = Math.min(width, (cv.width * size) / 54),
        height = (w * 84) / cv.width
      images.push(
        pdf
          .embedPng(cv.toDataURL())
          .then((img) =>
            page.drawImage(img, { x: right ? x - w : x, y: y - height * 0.25, width: w, height }),
          ),
      )
    }
  }
  const images = []
  box(0, 830, 595, 12, green)
  let mark
  if (logo)
    try {
      mark = await (logo.startsWith('data:image/png') ? pdf.embedPng(logo) : pdf.embedJpg(logo))
    } catch {}
  if (mark) {
    const size = mark.scaleToFit(65, 65)
    page.drawImage(mark, { x: 42, y: 745 + (65 - size.height) / 2, ...size })
  } else page.drawSvgPath(palm, { x: 44, y: 805, scale: 1.55, borderWidth: 1.8, borderColor: green })
  line(r.name, 120, 788, 22, bold, ink, 432)
  line(contact, 120, 768, 10, reg, muted, 433)
  line(details, 120, 751, 10, reg, muted, 433)
  box(42, 681, 511, 45, green)
  line(kind, 57, 696, 17, bold, white)
  line(test ? 'TEST · NO REAL FUNDS' : 'GHS', 537, 698, 10, bold, white, 220, true)
  let y = 648
  for (const [k, v] of rows) {
    line(k, 50, y, 10, reg, muted)
    line(v, 545, y, 11, bold, ink, 349, true)
    y -= 25
  }
  box(42, 126, 511, 246, sand)
  amounts.forEach(([k, v], i) => {
    const y = 340 - i * 36 - (i > 2 ? 9 : 0)
    if (i === 3) box(42, y - 13, 511, 41, green)
    const color = i === 3 ? white : ink
    line(k, 58, y, i === 3 ? 14 : 11, i === 3 ? bold : reg, color)
    line(v, 537, y, i === 3 ? 15 : 12, bold, color, 246, true)
  })
  line(
    test ? 'Training receipt · No funds transferred' : 'Thank you for choosing ' + r.name + '.',
    45,
    84,
    12,
    bold,
    green,
  )
  line('For enquiries, contact reception and quote the receipt number above.', 45, 63, 10, reg, muted)
  await Promise.all(images)
  const url = URL.createObjectURL(new Blob([await pdf.save()], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.download = r.number.replace(/[^\w-]/g, '_') + '.pdf'
  link.href = url
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export default function Receipt({ payment: p }) {
  const { h, notify } = useHotel(),
    [working, W] = useState(false)
  if (!p.receipt) return <p>Receipt unavailable.</p>
  const { r, kind, test, contact, details, rows, amounts } = content(p)
  return (
    <div className="receipt slip stack">
      <div className="row wrap">
        <div className="flex">
          {h.logo ? (
            <img src={h.logo} alt="Hotel logo" />
          ) : (
            <svg width="46" height="46" viewBox="0 0 34 34">
              <path d={palm} stroke="currentColor" fill="none" strokeWidth="1.8" />
            </svg>
          )}
          <div>
            <h2>{r.name}</h2>
            <small>{kind}</small>
          </div>
        </div>
        <button
          className="primary small no-print"
          disabled={working}
          onClick={async () => {
            W(true)
            try {
              await download(p, h.logo)
            } catch {
              notify('Could not download. Use Print to save a copy.', true)
            } finally {
              W(false)
            }
          }}
        >
          <Download />
          Download PDF
        </button>
      </div>
      <small>
        {contact}
        <br />
        {details}
      </small>
      {test && <b className="callout">TEST · No funds transferred</b>}
      <div>
        {rows.map(([k, v]) => (
          <div key={k} className="row">
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
      </div>
      <div className="invoiceAmounts">
        {amounts.map(([k, v], i) => (
          <div className={'row ' + (i === 3 ? 'highlight' : '')} key={k}>
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
      </div>
      {p.walletAfter != null && <small>Test wallet after payment · {money(p.walletAfter)}</small>}
    </div>
  )
}
