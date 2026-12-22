"use client";

import type { ComponentProps } from "react";
import { Finding } from "@/components/dashboard/finding";

/** One question of the EDA. Each says what its answer meant for the model, and leaves room for the department filter. */
export function Topic(props: Omit<ComponentProps<typeof Finding>, "whyLabel" | "room">) {
  return <Finding {...props} whyLabel="For the model:" room />;
}
