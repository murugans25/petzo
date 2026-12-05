import {NextResponse} from 'next/server';

export async function POST(){
  return NextResponse.json({error:'Petzo features are free. Payment is disabled.'},{status:410});
}
