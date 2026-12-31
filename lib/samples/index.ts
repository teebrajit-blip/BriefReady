import { SAMPLE_SET_A } from "./set-a";
import { SAMPLE_SET_B } from "./set-b";
import { SAMPLE_SET_C } from "./set-c";
import { SAMPLE_SET_D } from "./set-d";
import type { Sample } from "./types";

export type { DemoReply, ExpectedLabels, Sample, SampleTrait } from "./types";
export { TRAIT_LABELS } from "./types";

/** All 20 test-notebook samples, in a deliberate progression from vague to complete. */
export const SAMPLES: Sample[] = [
  ...SAMPLE_SET_A,
  ...SAMPLE_SET_B,
  ...SAMPLE_SET_C,
  ...SAMPLE_SET_D,
];

export const DEMO_SAMPLES: Sample[] = SAMPLES.filter((s) => s.demo);

export function getSample(id: string | null | undefined): Sample | undefined {
  if (!id) return undefined;
  return SAMPLES.find((s) => s.id === id);
}

export { verifyAll } from "../analyse";

