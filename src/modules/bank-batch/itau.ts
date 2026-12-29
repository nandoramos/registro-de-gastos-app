export type BankMovement = { id: string; date: string; time: string | null; description: string; kind: "purchase" | "vat" | "transfer" | "other"; debit: number; credit: number; vat: number };
const money = (raw: string) => { const s=raw.trim().replace(/\s/g,""); if (!s) return 0; const normalized=s.includes(",") ? s.replace(/\./g,"").replace(",",".") : s; const n=Number(normalized); return Number.isFinite(n) ? Math.round(n*100)/100 : NaN; };
export function parseItau(text: string): { movements: BankMovement[]; rejected: string[] } {
  const movements: BankMovement[]=[]; const rejected:string[]=[];
  for (const line of text.split(/\r?\n/)) {
    if (!/\b\d{2}-\d{2}-\d{2}\b/.test(line)) continue;
    const cells=line.includes("|") ? line.split("|").slice(1,-1).map(s=>s.trim()) : line.split(/\t/).map(s=>s.trim());
    if (cells.length<4) { rejected.push(line); continue; }
    const m=cells[0].match(/^(\d{2})-(\d{2})-(\d{2})$/);
    if (!m) { rejected.push(line); continue; }
    const date=`20${m[3]}-${m[2]}-${m[1]}`;
    if (Number.isNaN(Date.parse(date+"T00:00:00Z")) || new Date(date+"T00:00:00Z").toISOString().slice(0,10)!==date) { rejected.push(line); continue; }
    const timeMatch=cells[1].match(/\b([01]\\d|2[0-3]):([0-5]\\d)\b/); const time=timeMatch?timeMatch[0]:null;
    const description=cells[1].replace(/\[image\]\([^)]*\)/gi,"").replace(/\[[^\]]+\]\([^)]*\)/g,"").trim();
    const debit=money(cells[2]||""); const credit=money(cells[3]||"");
    if (!Number.isFinite(debit)||!Number.isFinite(credit)||debit<0||credit<0) { rejected.push(line); continue; }
    const kind= /^COMPRA\b/i.test(description) ? "purchase" : /^REDIVA\b/i.test(description) ? "vat" : /TRASPASO|TRANSFERENCIA/i.test(description) ? "transfer" : "other";
    movements.push({id:String(movements.length),date,time,description,kind,debit,credit,vat:0});
  }
  // Never guess a VAT association when several purchases share a merchant.
  for (const vat of movements.filter(x=>x.kind==="vat")) {
    const merchant=vat.description.replace(/^REDIVA\s*\d*/i,"").trim().toUpperCase();
    const candidates=movements.filter(x=>x.kind==="purchase"&&x.date===vat.date&&x.description.toUpperCase().replace(/^COMPRA\\s+/,"").startsWith(merchant)&&x.vat===0);
    if(candidates.length===1) candidates[0].vat=vat.credit;
  }
  return {movements,rejected};
}
export type Candidate = {id:string;date:string;createdDate:string;title:string;amount:number;gross:number;discount:number};
export function reconcile(movements:BankMovement[],expenses:Candidate[]) {
  const used=new Set<string>();
  return movements.filter(m=>m.kind==="purchase").map(m=>{
    const ranked=expenses.filter(e=>!used.has(e.id)).map(e=>{
      const delta=Math.abs(Date.parse(e.date)-Date.parse(m.date))/86400000;
      const enteredDelta=Math.abs(Date.parse(e.createdDate)-Date.parse(m.date))/86400000;
      const gap=Math.min(delta,enteredDelta);
      const gross=Math.abs(e.gross-m.debit)<0.011;
      const net=Math.abs(e.amount-(m.debit-m.vat))<0.011;
      const amount=Math.abs(e.amount-m.debit)<0.011;
      const discountedNet=m.vat===0&&e.amount<m.debit&&e.amount>=m.debit*0.97&&gap<=7;
      return {expense:e,score:(gross||net||amount?100:discountedNet?90:0)+(gap<=7?20:gap<=14?5:0)+(net&&m.vat>0?5:0),gap};
    }).filter(x=>x.score>=100).sort((a,b)=>b.score-a.score||a.gap-b.gap);
    const top=ranked[0], second=ranked[1];
    const status=!top?"missing":second&&second.score===top.score?"review":"matched";
    if(status==="matched") used.add(top.expense.id);
    return {movement:m,status,candidate:top?.expense??null,alternatives:ranked.slice(0,5).map(x=>x.expense)};
  });
}
