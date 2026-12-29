import { NextResponse } from "next/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { createHash, randomUUID } from "node:crypto";
import { getAccess, getAuthRuntime } from "@/modules/auth/server";
import { financialAccount, expenseCategory, expense, sourceEvent } from "@/db/schema";
import { adaptManualExpense } from "@/modules/expenses/domain";
import { parseItau } from "@/modules/bank-batch/itau";
export const runtime="nodejs";
export async function POST(request:Request){
 const access=await getAccess(request.headers);
 if(access.status!=="authorized")return NextResponse.json({error:"UNAUTHORIZED"},{status:401});
 const body=await request.json().catch(()=>null);
 if(!body||typeof body.text!=="string"||body.text.length>150000||typeof body.accountId!=="string"||typeof body.movementId!=="string"||typeof body.categoryId!=="string")return NextResponse.json({error:"INVALID_INPUT"},{status:400});
 const parsed=parseItau(body.text);if(parsed.rejected.length)return NextResponse.json({error:"UNRECOGNIZED_LINES"},{status:422});
 const row=parsed.movements.find(x=>x.id===body.movementId&&x.kind==="purchase");
 if(!row||row.debit<=0)return NextResponse.json({error:"INVALID_MOVEMENT"},{status:422});
 const chosenVat=body.vat===undefined?row.vat:Number(body.vat);
 if(!Number.isFinite(chosenVat)||chosenVat<0||chosenVat>=row.debit)return NextResponse.json({error:"INVALID_DISCOUNT"},{status:422});
 const merchant=(description:string)=>description.toUpperCase().replace(/[^A-ZÁÉÍÓÚÑ ]/g,"").replace(/^(COMPRA|REDIVA) */,"").trim();
 const purchaseMerchant=merchant(row.description).split(" ").slice(0,2).join(" ");
 const possibleRefund=parsed.movements.some(m=>m.kind==="vat"&&Math.abs(Date.parse(m.date)-Date.parse(row.date))<=3*86400000&&merchant(m.description).startsWith(purchaseMerchant)&&Math.abs(m.credit-chosenVat)<0.011);
 if(Math.abs(chosenVat-row.vat)>0.011&&!possibleRefund)return NextResponse.json({error:"DISCOUNT_NOT_IN_STATEMENT"},{status:422});
 const title=typeof body.title==="string"?body.title:row.description.replace(/^COMPRA\s+/i,"");
 const note=typeof body.note==="string"?body.note:"registro por lote";
 const operationTime=body.operationTime===undefined?row.time:body.operationTime;
 if(operationTime!==row.time)return NextResponse.json({error:"INVALID_TIME"},{status:422});
 const net=Math.round((row.debit-chosenVat)*100)/100;
 const adapted=adaptManualExpense({operationDate:row.date,operationTime,title,note,categoryId:body.categoryId,accountId:body.accountId,amount:net.toFixed(2),amountBeforeDiscount:row.debit.toFixed(2),discount:(-chosenVat).toFixed(2),currency:"UYU"});
 if(!adapted.ok)return NextResponse.json({error:adapted.error},{status:422});
 const db=getAuthRuntime().db;
 const fingerprint=createHash("sha256").update(JSON.stringify({userId:access.userId,accountId:body.accountId,date:row.date,description:row.description,debit:row.debit,occurrence:parsed.movements.filter(x=>x.kind==="purchase"&&x.date===row.date&&x.description===row.description&&x.debit===row.debit&&Number(x.id)<=Number(row.id)).length})).digest("hex");
 try {
 const result=await db.transaction(async tx=>{
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${fingerprint}))`);
  // A fingerprint only blocks re-import while its expense is active.\n  // Soft-deleted expenses retain their source event for audit purposes.\n  const [existing]=await tx.select({id:expense.id}).from(sourceEvent).innerJoin(expense,and(eq(expense.sourceEventId,sourceEvent.id),eq(expense.userId,access.userId),isNull(expense.voidedAt))).where(and(eq(sourceEvent.userId,access.userId),sql`${sourceEvent.originalPayload}->>'batchFingerprint' = ${fingerprint}`)).limit(1);
  if(existing)return {error:"ALREADY_REGISTERED"};
  const [account]=await tx.select({id:financialAccount.id}).from(financialAccount).where(and(eq(financialAccount.id,body.accountId),eq(financialAccount.userId,access.userId),eq(financialAccount.currency,"UYU"),isNull(financialAccount.archivedAt)));
  const [category]=await tx.select({id:expenseCategory.id}).from(expenseCategory).where(and(eq(expenseCategory.id,body.categoryId),eq(expenseCategory.userId,access.userId),isNull(expenseCategory.archivedAt)));
  if(!account||!category)return {error:"INVALID_REFERENCES"};
  // Do not silently create a likely duplicate; ask for manual resolution.
  const [similar]=await tx.select({id:expense.id}).from(expense).where(and(eq(expense.userId,access.userId),eq(expense.accountId,body.accountId),isNull(expense.voidedAt),sql`(${expense.operationDate} between (${row.date}::date - interval '14 days') and (${row.date}::date + interval '14 days')) and (abs(${expense.amount}::numeric - ${net}::numeric) < 0.01 or abs(${expense.amountBeforeDiscount}::numeric - ${row.debit}::numeric) < 0.01)`)).limit(1);
  if(similar)return {error:"POSSIBLE_DUPLICATE"};
  const eventId=randomUUID(),id=randomUUID();
  await tx.insert(sourceEvent).values({id:eventId,userId:access.userId,sourceType:"manual",originalPayload:{...adapted.value.original,batchFingerprint:fingerprint,bank:"itau",bankDescription:row.description,bankTime:row.time}});
  await tx.insert(expense).values({id,userId:access.userId,sourceEventId:eventId,...adapted.value.expense});
  return {id};
 });
 if("error" in result)return NextResponse.json(result,{status:409});
 return NextResponse.json(result,{status:201});
 }catch{return NextResponse.json({error:"SERVICE_UNAVAILABLE"},{status:503});}
}
