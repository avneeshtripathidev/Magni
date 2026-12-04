import { getCachedArtistProfile, fetchArtistStageVideos } from '@/app/utils/artistProfileData';
import ArtistProfileClient from './ArtistProfileClient';

export const revalidate = 3600;
export const dynamicParams = true;
export async function generateStaticParams() {
  return [];
}

export default async function ArtistProfilePage({ params }) {
  const awaitedParams = await params;
  const rawId = awaitedParams?.id || '';
  let decodedId = '';
  try {
    decodedId = decodeURIComponent(rawId).trim();
  } catch {
    decodedId = String(rawId).trim();
  }

  const artist = await getCachedArtistProfile(decodedId);
  const videos = await fetchArtistStageVideos(artist);

  return <ArtistProfileClient initialArtist={artist} initialVideos={videos} />;
}
