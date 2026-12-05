import {NextResponse} from 'next/server';

export async function POST(){
  return NextResponse.json({error:'Use Contact seller to send a free private enquiry.'},{status:410});
}
