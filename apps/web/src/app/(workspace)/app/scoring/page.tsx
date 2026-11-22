import type { Metadata } from "next";
import { PageHeader, Panel } from "@/components/dashboard/layout";
import { ScoringPlayground } from "@/components/scoring/scoring-playground";
import { features } from "@/lib/data";

export const metadata: Metadata = { title: "Scoring playground" };

export default function ScoringPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Model intelligence"
        title="Scoring playground"
        description="Send one feature vector to the FastAPI model and see its calibrated probability and the model's largest contributions. This is feature-vector scoring: there is no customer search, and no real household is loaded."
      />
      <Panel>
        <ScoringPlayground
          featureMeta={{ target_a: features.target_a, target_b: features.target_b }}
          demo={{ target_a: features.demo_vectors.target_a.values, target_b: features.demo_vectors.target_b.values }}
          demoLabel={features.demo_vectors.label_text}
        />
      </Panel>
    </div>
  );
}
