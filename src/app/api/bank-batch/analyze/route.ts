import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { and, eq, gte, lte, isNull, or } from "drizzle-orm";
import { getAccess, getAuthRuntime } from "@/modules/auth/server";
import { expense, financialAccount } from "@/db/schema";
import { parseItau, reconcile } from "@/modules/bank-batch/itau";
export const runtime="nodejs";
export async function POST(request:Request) {
  const access=await getAccess(await headers());
  if(access.status!=="authorized") return NextResponse.json({error:"UNAUTHORIZED"},{status:401});
  const body=await request.json().catch(()=>null);
  if(!body||typeof body.text!=="string"||body.text.length>150000||typeof body.accountId!=="string") return NextResponse.json({error:"INVALID_INPUT"},{status:400});
  const db=getAuthRuntime().db;
  const [account]=await db.select({id:financialAccount.id,currency:financialAccount.currency,name:financialAccount.name}).from(financialAccount).where(and(eq(financialAccount.id,body.accountId),eq(financialAccount.userId,access.userId)));
  if(!account||account.currency!=="UYU") return NextResponse.json({error:"INVALID_ACCOUNT"},{status:400});
  const parsed=parseItau(body.text);
  const dates=parsed.movements.map(m=>m.date).sort();
  if(!dates.length) return NextResponse.json({...parsed,results:[],account},{status:200});
  const start=new Date(dates[0]+"T00:00:00Z");start.setUTCDate(start.getUTCDate()-14);
  const end=new Date(dates[dates.length-1]+"T00:00:00Z");end.setUTCDate(end.getUTCDate()+14);
  const rows=await db.select({id:expense.id,date:expense.operationDate,createdAt:expense.createdAt,title:expense.title,amount:expense.amount,gross:expense.amountBeforeDiscount,discount:expense.discount}).from(expense).where(and(eq(expense.userId,access.userId),eq(expense.accountId,account.id),isNull(expense.voidedAt),or(and(gte(expense.operationDate,start.toISOString().slice(0,10)),lte(expense.operationDate,end.toISOString().slice(0,10))),and(gte(expense.createdAt,start),lte(expense.createdAt,end)))));
  const results=reconcile(parsed.movements,rows.map(r=>({id:r.id,date:r.date,createdDate:r.createdAt.toISOString().slice(0,10),title:r.title,amount:Number(r.amount),gross:Number(r.gross??r.amount),discount:Number(r.discount??0)})));
  return NextResponse.json({...parsed,results,account});
}
