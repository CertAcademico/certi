import { getAllParticipants } from '../../../lib/redis';

export const dynamic = 'force-dynamic';

export async function GET() {
  const participants = await getAllParticipants();
  return Response.json({ participants });
}
