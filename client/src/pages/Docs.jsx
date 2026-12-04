// Printable documents: admit card, certificates, transfer certificate, admission form.
import { fileUrl } from '../api.js';
import { useAuth } from '../ui.jsx';
import { Letterhead, docDate } from '../components.jsx';

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const words = (n) => n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '') : n < 1000 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + words(n % 100) : '') : words(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + words(n % 1000) : '');
const ORD = { One: 'First', Two: 'Second', Three: 'Third', Five: 'Fifth', Eight: 'Eighth', Nine: 'Ninth', Twelve: 'Twelfth' };
const ordinal = (n) => { const w = words(n).split(' '); const l = w.pop(); return [...w, ORD[l] || (l.endsWith('y') ? l.slice(0, -1) + 'ieth' : l + 'th')].join(' '); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const dateWords = (d) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return ''; const [y, m, day] = d.split('-').map(Number); return `${ordinal(day)} ${MONTHS[m - 1]} ${words(y)}`; };
const dayName = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' });
const Photo = ({ url }) => <div className="doc-photo">{url ? <img src={fileUrl(url)} alt="" /> : 'Affix photo'}</div>;
const Signs = ({ items }) => <div className="doc-signs">{items.map(i => <div key={i}>{i}</div>)}</div>;

// ---------------------------------------------------------------- Admit card (two per A4 page)
export function AdmitCard({ card }) {
  const s = card.student;
  return (<div className="half-page" style={{ border: '2px solid #1e3a8a', borderRadius: 6, padding: '5mm 6mm', marginBottom: '6mm' }}>
    <Letterhead title="Admit Card" subtitle={card.exam.name} />
    <div style={{ display: 'flex', gap: 12 }}>
      <table className="doc-table" style={{ margin: 0 }}><tbody>
        <tr><td className="k">Student's name</td><td><b>{s.name}</b></td><td className="k" style={{ width: '18%' }}>Roll No.</td><td><b>{s.roll_no || '—'}</b></td></tr>
        <tr><td className="k">Admission No.</td><td>{s.admission_no}</td><td className="k">Class</td><td><b>{s.class}-{s.section}</b></td></tr>
        <tr><td className="k">Father's name</td><td>{s.father_name || '—'}</td><td className="k">Date of birth</td><td>{docDate(s.dob)}</td></tr>
        <tr><td className="k">Mother's name</td><td colSpan={3}>{s.mother_name || '—'}</td></tr>
      </tbody></table>
      <Photo url={s.photo_url} />
    </div>
    <table className="doc-table"><thead><tr><th>Date</th><th>Day</th><th>Subject</th><th>Time</th><th>Room</th><th>Invigilator's sign</th></tr></thead><tbody>
      {card.papers.length ? card.papers.map((p, k) => <tr key={k}><td>{docDate(p.exam_date)}</td><td>{dayName(p.exam_date)}</td><td><b>{p.subject}</b></td>
        <td>{p.start_time}{p.end_time ? `–${p.end_time}` : ''}</td><td>{p.room || ''}</td><td /></tr>)
        : <tr><td colSpan={6} style={{ textAlign: 'center', color: '#666' }}>Date sheet will be announced</td></tr>}
    </tbody></table>
    <div style={{ fontSize: 11, color: '#333' }}><b>Instructions:</b> Bring this admit card to every exam · Reach 15 minutes before the start · Mobile phones and calculators are not allowed · Use blue/black pen only.</div>
    <Signs items={[`Class Teacher${card.class_teacher ? ` (${card.class_teacher})` : ''}`, 'Exam Controller', 'Principal']} />
    <div style={{ fontSize: 10, color: '#666', marginTop: 4 }}>Issued on {docDate(card.issued_on)}</div>
  </div>);
}
export function AdmitCardPages({ cards }) {
  const pages = [];
  for (let k = 0; k < cards.length; k += 2) pages.push(cards.slice(k, k + 2));
  return pages.map((pair, k) => <div key={k} className="print-page">{pair.map(c => <AdmitCard key={c.student.id + '-' + c.exam.id} card={c} />)}</div>);
}

// ---------------------------------------------------------------- Certificates
export function CertificateDoc({ c }) {
  const { school } = useAuth();
  if (c.layout === 'award') {
    return (<div className="print-page landscape"><div style={{ margin: '5mm', border: '10px double #b8860b', outline: '2px solid #1e3a8a', outlineOffset: '-16px', padding: '14mm 20mm', minHeight: '182mm', textAlign: 'center', fontFamily: 'Georgia, "Times New Roman", serif', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div><img src="./icon.svg" alt="" style={{ width: 60, height: 60 }} />
        <div style={{ fontSize: 24, fontWeight: 700, color: '#1e3a8a' }}>{school.school_name}</div>
        <div style={{ fontSize: 12, color: '#555' }}>{school.school_address}</div></div>
      <div><div style={{ fontSize: 40, color: '#b8860b', fontWeight: 700, letterSpacing: '.02em', margin: '6mm 0 2mm' }}>{c.title}</div>
        <div style={{ fontSize: 15, color: '#444' }}>is proudly presented to</div>
        <div style={{ fontSize: 34, fontStyle: 'italic', color: '#1e3a8a', margin: '3mm 0', borderBottom: '1px solid #b8860b', display: 'inline-block', padding: '0 12mm' }}>{c.student_name}</div>
        <p style={{ fontSize: 16, lineHeight: 1.6, maxWidth: '210mm', margin: '4mm auto 0', color: '#222', whiteSpace: 'pre-wrap' }}>{c.body}</p></div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 12, fontFamily: 'Inter, sans-serif' }}>
        <div style={{ textAlign: 'left', color: '#555' }}>Certificate No. {c.cert_no}<br />Date: {docDate(c.issued_on)}</div>
        <div style={{ borderTop: '1px solid #333', padding: '4px 30px' }}>Class Teacher</div>
        <div style={{ borderTop: '1px solid #333', padding: '4px 30px' }}>Principal</div></div>
    </div></div>);
  }
  return (<div className="print-page" style={{ minHeight: '270mm', display: 'flex', flexDirection: 'column' }}>
    <Letterhead />
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}><span>Ref. No.: <b>{c.cert_no}</b></span><span>Date: <b>{docDate(c.issued_on)}</b></span></div>
    <h2 style={{ textAlign: 'center', textDecoration: 'underline', margin: '14mm 0 8mm', fontSize: 22, letterSpacing: '.03em', color: '#111' }}>{c.title.toUpperCase()}</h2>
    <div style={{ fontSize: 15, lineHeight: 1.9, whiteSpace: 'pre-wrap', textAlign: 'justify', flex: 1 }}>{c.body}</div>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 30, fontSize: 13 }}><div>Place: {school.school_address?.split(',').slice(-1)[0]?.trim()}<br />Date: {docDate(c.issued_on)}</div>
      <div style={{ textAlign: 'center' }}><div style={{ height: 40 }} /><div style={{ borderTop: '1px solid #333', padding: '4px 30px' }}>Principal<br /><small>(with school seal)</small></div></div></div>
  </div>);
}

// ---------------------------------------------------------------- Transfer certificate
export const TC_ROWS = [
  ['student_name', 'Name of the pupil'], ['mother_name', "Mother's name"], ['father_name', "Father's / Guardian's name"], ['nationality', 'Nationality'],
  ['category', 'Whether the pupil belongs to SC / ST / OBC (category)'], ['dob', 'Date of birth (in figures)', 'date'], ['dob_words', 'Date of birth (in words)'],
  ['admission_date', 'Date of first admission in the school', 'date'], ['admission_class', 'Class at first admission'], ['last_class', 'Class in which the pupil last studied (in words)'],
  ['last_exam', 'School / Board annual examination last taken, with result'], ['failed_in_same_class', 'Whether failed, if so once / twice in the same class'],
  ['subjects', 'Subjects studied'], ['promotion', 'Whether qualified for promotion to a higher class'], ['fees_paid_upto', 'Month up to which the pupil has paid school dues'],
  ['fee_concession', 'Any fee concession availed of; if so, the nature of such concession'], ['working_days', 'Total number of working days (this session)'],
  ['days_present', 'Total number of working days present'], ['ncc_scout', 'Whether NCC cadet / Boy Scout / Girl Guide'], ['games', 'Games played or extra-curricular activities'],
  ['conduct', 'General conduct'], ['application_date', 'Date of application for certificate', 'date'], ['issue_date', 'Date of issue of certificate', 'date'],
  ['reason', 'Reason for leaving the school'], ['remarks', 'Any other remarks'],
];
export function TCDoc({ tc }) {
  const d = tc.data;
  return (<div className="print-page">
    <Letterhead title="Transfer Certificate" subtitle={tc.status === 'Cancelled' ? 'CANCELLED' : 'School Leaving Certificate'} />
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}><span>TC No.: <b>{tc.tc_no}</b></span><span>Admission No.: <b>{tc.admission_no || d.admission_no}</b></span></div>
    <table className="doc-table"><tbody>{TC_ROWS.map(([k, l, t], i) => <tr key={k}><td style={{ width: 28 }}>{i + 1}.</td><td className="k" style={{ width: '48%' }}>{l}</td>
      <td><b>{t === 'date' ? (d[k] ? docDate(d[k]) : '') : String(d[k] ?? '')}</b></td></tr>)}</tbody></table>
    <div style={{ fontSize: 11.5, marginTop: 6 }}>Certified that the above information is in accordance with the school register.</div>
    <Signs items={['Prepared by (Class Teacher)', 'Checked by', 'Principal (with seal)']} />
  </div>);
}

// ---------------------------------------------------------------- Admission form (filled, or blank)
export function AdmissionFormDoc({ s = {}, blank }) {
  const { school } = useAuth();
  const v = (k) => (blank ? '' : s[k] ?? '');
  const Row = ({ items }) => <tr>{items.map(([l, k, fmtd]) => [<td key={l} className="k" style={{ width: '20%' }}>{l}</td>, <td key={l + 'v'}><b>{blank ? '' : fmtd ? fmtd(s[k]) : v(k)}</b></td>])}</tr>;
  const g = { M: 'Male', F: 'Female', Other: 'Other' };
  return (<div className="print-page">
    <Letterhead title="Admission Form" subtitle={`Session ${school.academic_year || ''}`} />
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <table className="doc-table" style={{ margin: 0 }}><tbody>
        <tr><td className="k">Admission No.</td><td><b>{v('admission_no')}</b></td><td className="k">Date of admission</td><td><b>{blank ? '' : docDate(s.admission_date)}</b></td></tr>
        <tr><td className="k">Class admitted to</td><td><b>{blank ? '' : `${s.class}-${s.section}`}</b></td><td className="k">Roll No.</td><td><b>{v('roll_no')}</b></td></tr>
      </tbody></table>
      <Photo url={blank ? null : s.photo_url} />
    </div>
    <div className="doc-section">1. Student details</div>
    <table className="doc-table"><tbody>
      <tr><td className="k" style={{ width: '20%' }}>Full name</td><td colSpan={3}><b>{v('name')}</b></td></tr>
      <Row items={[['Date of birth', 'dob', docDate], ['Gender', 'gender', (x) => g[x] || x || '']]} />
      <tr><td className="k">DOB in words</td><td colSpan={3}><b>{blank ? '' : dateWords(s.dob)}</b></td></tr>
      <Row items={[['Blood group', 'blood_group'], ['Nationality', 'nationality']]} />
      <Row items={[['Religion', 'religion'], ['Category', 'category']]} />
      <Row items={[['Mother tongue', 'mother_tongue'], ['Aadhaar No.', 'aadhaar_no']]} />
    </tbody></table>
    <div className="doc-section">2. Parents / guardian</div>
    <table className="doc-table"><tbody>
      <Row items={[["Father's name", 'father_name'], ['Occupation', 'father_occupation']]} />
      <Row items={[["Father's mobile", 'father_mobile'], ['Email', 'email']]} />
      <Row items={[["Mother's name", 'mother_name'], ['Occupation', 'mother_occupation']]} />
      <Row items={[["Mother's mobile", 'mother_mobile'], ['Guardian (if any)', 'guardian_name']]} />
      <Row items={[['Primary mobile (SMS)', 'mobile'], ['', '']]} />
      <tr><td className="k">Residential address</td><td colSpan={3} style={{ height: blank ? 44 : undefined }}><b>{v('address')}</b></td></tr>
    </tbody></table>
    <div className="doc-section">3. Previous school & other details</div>
    <table className="doc-table"><tbody>
      <Row items={[['Previous school', 'previous_school'], ['Class passed', 'previous_class']]} />
      <Row items={[['School bus route', 'route_no'], ['Fee concession', 'concession_pct', (x) => (Number(x) > 0 ? `${x}%` : 'No')]]} />
      <tr><td className="k">Medical conditions / allergies</td><td colSpan={3} style={{ height: blank ? 30 : undefined }}><b>{v('medical_notes')}</b></td></tr>
    </tbody></table>
    <div className="doc-section">Declaration</div>
    <div style={{ fontSize: 11.5 }}>I hereby declare that the information given above is true to the best of my knowledge. I agree to abide by the rules and regulations of {school.school_name} and to pay the school fees on time.</div>
    <div style={{ fontSize: 11.5, marginTop: 4 }}>Documents attached: ☐ Birth certificate ☐ Aadhaar card ☐ Previous school TC ☐ Report card ☐ Photographs ☐ Address proof</div>
    <Signs items={["Father's / Guardian's signature", "Mother's signature", 'Principal']} />
    <div style={{ fontSize: 10.5, color: '#555', marginTop: 10, borderTop: '1px dashed #999', paddingTop: 6 }}>For office use: Admission No. ____________ · Fee receipt No. ____________ · Checked by ____________</div>
  </div>);
}
