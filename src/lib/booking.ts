export type Config = { softStart: string; peakStart: number; weekendPeak: boolean };
export const DEFAULT_CONFIG: Config = { softStart: '2026-11-01', peakStart: 17, weekendPeak: true };
export const HOURS = Array.from({length:16},(_,i)=>i+7);
export function bangkokDate(now = new Date()) { return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(now); }
export function addDays(date: string,n: number) { const d=new Date(date+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
export function monthEnd(start: string) { const d=new Date(start+'T12:00:00Z'), day=d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()+1); const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate(); d.setUTCDate(Math.min(day,last)); return d.toISOString().slice(0,10); }
export function validDate(date: unknown): date is string { return typeof date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date+'T12:00:00Z')) && new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date; }
export function isPromo(date:string,c:Config) { return date>=c.softStart && date<monthEnd(c.softStart); }
export function isPeak(date:string,hour:number,c:Config) { const day=new Date(date+'T12:00:00Z').getUTCDay(); return hour>=c.peakStart || (c.weekendPeak && (day===0||day===6)); }
export function quote(date:string,hours:number[],c:Config) { const lines=hours.slice().sort((a,b)=>a-b).map(hour=>({hour,peak:isPeak(date,hour,c),price:isPeak(date,hour,c)?450:320})); const subtotal=lines.reduce((s,l)=>s+l.price,0),discount=isPromo(date,c)?subtotal/2:0; return {lines,subtotal,discount,total:subtotal-discount}; }
export function validateSelection(date:unknown,court:unknown,hours:unknown,now=new Date()): string|null {
  if(!validDate(date)||date<bangkokDate(now)||date>addDays(bangkokDate(now),90)) return 'เลือกวันที่ตั้งแต่วันนี้ถึง 90 วันข้างหน้า';
  if(!Number.isInteger(court)||Number(court)<1||Number(court)>4) return 'กรุณาเลือกสนาม 1–4';
  if(!Array.isArray(hours)||!hours.length||hours.length>4||hours.some(h=>!Number.isInteger(h)||!HOURS.includes(h))||new Set(hours).size!==hours.length) return 'เลือกเวลา 1–4 ชั่วโมง';
  const sorted=[...hours].sort((a,b)=>a-b); if(sorted.some((h,i)=>i>0&&h!==sorted[i-1]+1)) return 'กรุณาเลือกเวลาต่อเนื่องกัน';
  if(hours.some(h=>new Date(`${date}T${String(h).padStart(2,'0')}:00:00+07:00`)<=now)) return 'ช่วงเวลานี้ผ่านไปแล้ว กรุณาเลือกเวลาใหม่';
  return null;
}
export function validateConfig(c:Config) { return validDate(c.softStart)&&Number.isInteger(c.peakStart)&&c.peakStart>=7&&c.peakStart<=22&&typeof c.weekendPeak==='boolean'; }
