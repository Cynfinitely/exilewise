import { noindexMetadata } from '@/lib/seo/metadata';
import { SavedLibrary } from '@/components/plans/SavedLibrary';
import { CRAFT_PLANNER_ENABLED } from '@/lib/games/config';
import { PageHeader } from '@/components/ui/PageHeader';

export const metadata = noindexMetadata(
  CRAFT_PLANNER_ENABLED ? 'Saved Plans' : 'Saved Bases'
);

export default function PlansPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title={
          CRAFT_PLANNER_ENABLED ? 'Saved Plans & Favorites' : 'Saved Bases'
        }
        description={
          CRAFT_PLANNER_ENABLED
            ? 'Your crafting plans and favorite bases, saved in this browser.'
            : 'The base items you starred, saved in this browser.'
        }
      />
      <SavedLibrary />
    </div>
  );
}
