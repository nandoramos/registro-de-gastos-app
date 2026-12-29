import { describe,expect,it } from "vitest";
import { parseItau,reconcile } from "./itau";
describe("Itaú lote",()=>{
 const input=[
 "| 28-12-26 | COMPRA MERCADO LA O | 280.00 | |",
 "| 28-12-26 | REDIVA 19210MERCADO LA O | | 4.59 |",
 "| 28-12-26 | COMPRA ANCAP SAN LU | 254.00 | |",
 "| 28-12-26 | REDIVA 19210ANCAP SAN LU | | 4.16 |",
 "| 28-12-26 | TRASPASO DE ILINK | | 6548.75 |",
 "| 29-12-26 | COMPRA DAMIAN TEJER | 1183.06 | |",
 "| 29-12-26 | REDIVA 19210DAMIAN TEJER | | 19.40 |",
 "| 29-12-26 | COMPRA SUPERMERCADO | 674.74 | |",
 "| 29-12-26 | REDIVA 19210SUPERMERCADO | | 3.26 |",
 ].join("\n");
 it("parses purchases, VAT and transfers without treating credit as expense",()=>{
  const p=parseItau(input);expect(p.rejected).toEqual([]);
  expect(p.movements.filter(x=>x.kind==="purchase")).toHaveLength(4);
  expect(p.movements.filter(x=>x.kind==="vat")).toHaveLength(4);
  expect(p.movements.filter(x=>x.kind==="transfer")).toHaveLength(1);
  expect(p.movements[0].debit).toBe(280);
  expect(p.movements[0].vat).toBe(4.59);
 });
 it("matches gross and net, flags the two real missing purchases",()=>{
  const p=parseItau(input);
  const result=reconcile(p.movements,[
   {id:"a",date:"2026-12-27",createdDate:"2026-12-28",title:"Super",amount:275.41,gross:280,discount:-4.59},
   {id:"b",date:"2026-12-28",createdDate:"2026-12-28",title:"Cerveza",amount:249.84,gross:249.84,discount:0},
  ]);
  expect(result.map(r=>r.status)).toEqual(["matched","matched","missing","missing"]);
 });
 it("preserves the purchase time without borrowing refund time",()=>{const p=parseItau("| 29-12-26 | COMPRA SUPERMERCADO 14:35 | 674.74 | |\\n| 29-12-26 | REDIVA 19210SUPERMERCADO 19:10 | | 3.26 |");expect(p.movements[0].time).toBe("14:35");expect(p.movements[0].vat).toBe(0);});
 it("does not guess repeated merchant VAT refunds",()=>{
  const p=parseItau(["28-12-26\tCOMPRA ANCAP\t408.00\t","28-12-26\tCOMPRA ANCAP\t254.00\t","28-12-26\tREDIVA 19210ANCAP\t\t4.16"].join("\n"));
  expect(p.movements.filter(x=>x.kind==="purchase").every(x=>x.vat===0)).toBe(true);
 });
});
