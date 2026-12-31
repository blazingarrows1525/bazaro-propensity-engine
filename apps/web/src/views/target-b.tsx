/**
 * The full membership page (Target B of the brief), rendered only when BAZARO_DATA_PUBLICATION is "full". In
 * withheld builds next.config.ts aliases this module to views/withheld.tsx, so the chart code it imports never
 * enters the public build (F-11).
 */
import { Bars3D } from "@/components/charts/bars-3d";
import { Columns } from "@/components/charts/columns";
import { Finding } from "@/components/dashboard/finding";
import { PageHeader } from "@/components/dashboard/layout";
import { ProvenanceBadge, SyntheticBanner } from "@/components/provenance/provenance";
import { targetA, targetB } from "@/lib/data";
import { club, joiners, joinersFound, of100 } from "@/lib/story";

export default function TargetBView() {
  const found = joinersFound(targetA, targetB);
  const met = found.model >= found.goal;
  return (
    <div className="space-y-6">
      <PageHeader title="Membership test" synthetic ground="rose" cast={["cereal", "juice", "ice-cream"]} badge={<ProvenanceBadge kind="synthetic" />} description="Who would join a Bazaro club? The shop has no club yet, so we simulated one." />
      <SyntheticBanner>The households and their shopping are real. Who joins is made up by the computer. Please make no business decision from this page.</SyntheticBanner>

      <dl aria-label="The simulated club" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {club(targetB).map((c) => (
          <div key={c.name} className="panel border-2 border-dashed border-target-b p-5">
            <dt className="font-bold">{c.name}</dt>
            <dd className="mt-1 text-[1.7rem] font-extrabold leading-tight tracking-[-0.03em] text-target-b [font-stretch:112%] sm:text-[2rem]">{c.value}</dd>
          </div>
        ))}
      </dl>

      <Finding id="joiners" synthetic title="Bigger shoppers join more often" text="The share that joined, in four equal groups from small to big spenders." todoLabel="Good to know:" todo="this follows from how we set up the test. Check it again with real sign-ups.">
        <Bars3D synthetic ground="rose" label="SYNTHETIC: share of households that joined, by how much they spend" data={joiners(targetB)} />
      </Finding>

      <Finding id="found" synthetic title={`The list finds ${of100(found.model)} joiners. The goal is ${Math.round(found.goal * 100)}`} text={`Of 100 households that joined, how many are in the top 10% of the list? ${met ? "The goal is reached." : "Better than chance, but the goal is not reached yet."}`} todoLabel="Next step:" todo="use real sign-ups from Bazaro. The same system can learn from them.">
        <div className="mx-auto max-w-2xl"><Columns synthetic label="SYNTHETIC: of 100 joiners, how many are in the top 10% of the list" data={found.columns} /></div>
      </Finding>
    </div>
  );
}
