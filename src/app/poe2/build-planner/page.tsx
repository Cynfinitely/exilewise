import { BuildPlannerPage } from '@/components/buildplan/BuildPlannerPage';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata = pageMetadata('/poe2/build-planner');

export default function Poe2BuildPlannerPage() {
  return <BuildPlannerPage game="poe2" />;
}
