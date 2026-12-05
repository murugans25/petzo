import {NextRequest,NextResponse} from 'next/server';
import {localEnabled,validOrigin} from '../../../lib/server/admin-auth';
import {getRecordById} from '../../../lib/server/supabase-data';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
 if(!localEnabled())return NextResponse.json({error:'Owner contact is unavailable.'},{status:503});
 if(!validOrigin(request))return NextResponse.json({error:'Invalid request origin.'},{status:403});
 try{
  const body=await request.json() as {petId?:number};
  if(!Number.isSafeInteger(body.petId)||Number(body.petId)<1)return NextResponse.json({error:'Choose a valid pet profile.'},{status:400});
  const pet=(await getRecordById<Record<string,unknown>>('pets',Number(body.petId)))?.data;
  if(!pet||pet.status!=='approved'||pet.availability===false)return NextResponse.json({error:'This pet profile is not available.'},{status:404});
  if(pet.shareContactEmail!==true)return NextResponse.json({error:'This owner has not chosen to share an email address.'},{status:404});
  const email=typeof pet.ownerEmail==='string'?pet.ownerEmail.trim():'';
  if(!email)return NextResponse.json({error:'The owner has not provided public contact details yet.'},{status:404});
  return NextResponse.json({email,petName:pet.name},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({error:'Unable to reveal owner contact details.'},{status:503})}
}
