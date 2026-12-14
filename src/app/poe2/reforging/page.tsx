import Link from 'next/link';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  BLOODVIALS,
  COMMUNITY_SOURCE,
  FORGEMARK_ROWS,
} from '@/lib/poe2/reforging/content';
import {
  getReforgingSnapshot,
  REFORGING_UPDATED,
} from '@/lib/poe2/reforging/data';
import type { BloodvialMod } from '@/lib/poe2/reforging/types';
import { articleJsonLd, breadcrumbJsonLd } from '@/lib/seo/jsonld';
import { pageMetadata } from '@/lib/seo/metadata';
import { seoPage } from '@/lib/seo/pages';

export const metadata = pageMetadata('/poe2/reforging');

const STEPS = [
  {
    title: 'Win the material',
    body: 'Conquer a castle and open its treasury. The reforging materials are found there.',
  },
  {
    title: 'Mark a modifier',
    body: 'Use the material on a Rare item and pick the modifier you want gone. A Forgemark takes its place.',
  },
  {
    title: 'Reforge at the bench',
    body: 'Put the item in the Reforging Bench. Each mark becomes a random fractured modifier.',
  },
  {
    title: 'Keep crafting',
    body: 'Fractured modifiers are locked, so later crafting on the item cannot remove them.',
  },
];

const TH = 'py-2 pr-4 font-medium';
const TD = 'py-2 pr-4 align-top';

function Community() {
  return (
    <sup>
      <a
        href="#sources"
        aria-label="From a community guide, see sources"
        className="text-forge-rust-strong hover:underline"
      >
        C
      </a>
    </sup>
  );
}

function ModTable({
  mods,
  caption,
}: {
  mods: BloodvialMod[];
  caption: string;
}) {
  const rows = [...mods].sort((a, b) =>
    a.items.join().localeCompare(b.items.join())
  );
  return (
    <div className="table-scroll">
      <table className="w-full min-w-[480px] border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-forge-border text-xs uppercase tracking-wide text-forge-muted">
            <th scope="col" className={`${TH} w-2/5`}>
              Item
            </th>
            <th scope="col" className={TH}>
              Suffix it can add
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(m => (
            <tr key={m.text} className="border-b border-forge-border/40">
              <td className={`${TD} text-forge-muted`}>{m.items.join(', ')}</td>
              <td className={`${TD} text-forge-goldbright`}>{m.text}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ReforgingPage() {
  const { materials, bloodvialMods, gameVersion } = getReforgingSnapshot();
  const name = (id: string) => materials.find(m => m.id === id)?.name ?? id;

  return (
    <div className="mx-auto max-w-4xl space-y-12">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Path of Exile 2', path: '/poe2' },
            { name: 'Reforging', path: '/poe2/reforging' },
          ]),
          articleJsonLd({
            headline: 'PoE 2 reforging: Forgemarks and Bloodvial modifiers',
            path: '/poe2/reforging',
            description: seoPage('/poe2/reforging').description,
            dateModified: REFORGING_UPDATED,
          }),
        ]}
      />
      <header className="pt-2 text-center">
        <p className="eyebrow">PoE 2 · Conquerors of Wraeclast</p>
        <h1 className="display mt-3 text-4xl sm:text-5xl">PoE 2 reforging</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-forge-muted">
          Swap a modifier you don&apos;t want for a random fractured one. Here
          is every material, the items it works on and the{' '}
          {bloodvialMods.length} modifiers Bloodvials can add.
        </p>
        <p className="mt-3 text-xs text-forge-muted">
          Game data {gameVersion} · Updated{' '}
          <time dateTime={REFORGING_UPDATED}>{REFORGING_UPDATED}</time>
        </p>
      </header>

      <section aria-labelledby="how" className="space-y-5">
        <h2 id="how" className="display text-2xl">
          How reforging works
        </h2>
        <ol className="grid gap-5 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.title} className="panel p-5">
              <h3 className="display text-lg">
                {i + 1}. {s.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-forge-muted">
                {s.body}
              </p>
            </li>
          ))}
        </ol>
        <p className="text-sm leading-relaxed text-forge-muted">
          An item can be reforged only once, so mark every modifier you want
          replaced before you use the bench.
          <Community />
        </p>
      </section>

      <section aria-labelledby="forgemarks" className="space-y-5">
        <h2 id="forgemarks" className="display text-2xl">
          Forgemark materials
        </h2>
        <div className="table-scroll panel px-4 py-2">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Reforging materials by item type and Forgemark strength
            </caption>
            <thead>
              <tr className="border-b border-forge-border text-xs uppercase tracking-wide text-forge-muted">
                <th scope="col" className={TH}>
                  Item
                </th>
                <th scope="col" className={TH}>
                  Forgemark
                </th>
                <th scope="col" className={TH}>
                  Greater
                </th>
                <th scope="col" className={TH}>
                  Perfect
                </th>
                <th scope="col" className={TH}>
                  Upgrading
                </th>
              </tr>
            </thead>
            <tbody>
              {FORGEMARK_ROWS.map(r => (
                <tr key={r.id} className="border-b border-forge-border/40">
                  <th scope="row" className={`${TD} font-normal`}>
                    {r.items}
                  </th>
                  {['Low', '', 'High', 'ModTier'].map(tier => (
                    <td key={tier} className={`${TD} text-forge-goldbright`}>
                      {name(r.id + tier)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row" className={`${TD} font-normal`}>
                  Jewel
                </th>
                <td className={`${TD} text-forge-goldbright`}>
                  {name('ConquerorsReforgeJewel')}
                </td>
                <td className={`${TD} text-forge-muted`} colSpan={3}>
                  None
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <ul className="list-inside list-disc space-y-1.5 text-sm leading-relaxed text-forge-muted">
          <li>
            The plain materials (Crimson Iron, Scarlet Hide, Vermilion Gold)
            work on items up to item level 64.
            <Community />
          </li>
          <li>
            Greater marks add modifiers of level 35 or higher, Perfect marks
            level 50 or higher.
            <Community />
          </li>
          <li>
            Upgrading marks keep the modifier and raise its tier at the bench.
            They only work on items up to item level 35.
            <Community />
          </li>
        </ul>
      </section>

      <section aria-labelledby="bloodvials" className="space-y-6">
        <div className="space-y-2">
          <h2 id="bloodvials" className="display text-2xl">
            Bloodvials and their modifiers
          </h2>
          <p className="text-sm leading-relaxed text-forge-muted">
            A Bloodvial puts a Bloodmark in place of a suffix. The mark turns
            into one of these suffixes, which need modifier level 65. The game
            files don&apos;t say how likely each one is. They list no modifiers
            for jewels, so what a Bloodstone of Sevira adds is still unknown.
          </p>
        </div>
        {BLOODVIALS.map(v => (
          <section
            key={v.id}
            aria-labelledby={v.bloodline}
            className="panel space-y-3 p-5"
          >
            <h3 id={v.bloodline} className="display text-xl">
              {name(v.id)}
            </h3>
            <p className="text-sm text-forge-muted">{v.note}</p>
            <ModTable
              caption={`Suffixes ${name(v.id)} can add`}
              mods={bloodvialMods.filter(m =>
                m.bloodlines.includes(v.bloodline)
              )}
            />
          </section>
        ))}
      </section>

      <section
        id="sources"
        aria-labelledby="sources-heading"
        className="panel-inset space-y-2 p-5 text-sm leading-relaxed text-forge-muted"
      >
        <h2 id="sources-heading" className="display text-lg">
          Sources
        </h2>
        <p>
          Material texts and the Bloodvial pools come from the game files. Two
          more modifiers (one for belts, one for sceptres) exist there without a
          readable text. Which vial uses which pool follows from the internal
          names in those files.
        </p>
        <p>
          Statements marked C come from{' '}
          <a
            href={COMMUNITY_SOURCE.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-forge-rust-strong underline-offset-4 hover:underline"
          >
            {COMMUNITY_SOURCE.name}
          </a>{' '}
          and may change while players test the league.
        </p>
        <p>
          Looking for the modifiers an item can roll normally? See{' '}
          <Link
            href="/poe2/items"
            className="text-forge-rust-strong underline-offset-4 hover:underline"
          >
            PoE 2 items and modifiers
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
