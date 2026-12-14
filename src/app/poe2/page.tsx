import { noindexMetadata } from '@/lib/seo/metadata';
import { GameHub } from '@/components/games/GameHub';

// A thin hub: reachable and followed, but not listed in search.
export const metadata = noindexMetadata('Path of Exile 2 tools');

export default function Poe2Page() {
  return <GameHub game="poe2" />;
}
