import type { Metadata } from "next";
import { PageHeader, Panel } from "@/components/dashboard/layout";
import { ScoringPlayground } from "@/components/scoring/scoring-playground";
import { NotConfiguredState } from "@/components/feedback/states";
import { features, WITHHELD } from "@/lib/data";
import { LIVE_DEPLOYMENT, PUBLIC_DEPLOYMENT } from "@/lib/deployment";

export const metadata: Metadata = { title: "Scoring playground" };

export default function ScoringPage() {
  if (PUBLIC_DEPLOYMENT || WITHHELD) {
    return (
      <div className="space-y-8">
        <PageHeader
          eyebrow="Model intelligence"
          title="Scoring playground"
          ground="salmon"
          cast={["juice", "eggs", "soda"]}
          description="In the local Docker build this page sends one feature vector to the FastAPI model and shows its calibrated probability and largest contributions. It is feature-vector scoring: there is no customer search and no real household."
        />
        <NotConfiguredState>
          This is the public analytics-only deployment. No model is deployed with it, no API is connected and no request is made,
          so no prediction is shown here, illustrative or otherwise.
        </NotConfiguredState>
        <Panel className="space-y-3 text-sm">
          <h2 className="text-base font-semibold">How scoring works in the local build</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>The form is built from the model&apos;s own feature list and allowed category values, read from the API.</li>
            <li>It starts from a demo vector of aggregate medians, labelled as not a real household; cleared fields are sent as missing.</li>
            <li>The web server forwards at most five records to the API, with a fixed target, a size cap and a timeout.</li>
            <li>The answer is a calibrated probability, the model version, its provenance and disclaimer, and the largest TreeSHAP contributions in raw log-odds.</li>
            <li>Target B answers carry a SYNTHETIC banner inside the result.</li>
          </ul>
        </Panel>
      </div>
    );
  }
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Model intelligence"
        title="Scoring playground"
        ground="salmon"
        cast={["juice", "eggs", "soda"]}
        description={
          LIVE_DEPLOYMENT
            ? "Send one feature vector to the model and see its calibrated probability and the model's largest contributions. On this public site the two models run inside the web service and give the FastAPI service's answers. This is feature-vector scoring: there is no customer search, and no real household is loaded."
            : "Send one feature vector to the FastAPI model and see its calibrated probability and the model's largest contributions. This is feature-vector scoring: there is no customer search, and no real household is loaded."
        }
      />
      <ScoringPlayground
        featureMeta={{ target_a: features.target_a, target_b: features.target_b }}
        demo={{ target_a: features.demo_vectors.target_a.values, target_b: features.demo_vectors.target_b.values }}
        demoLabel={features.demo_vectors.label_text}
      />
    </div>
  );
}
