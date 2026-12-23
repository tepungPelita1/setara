"use client";

import type { ComponentProps } from "react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";

/** Amount field. The value stays text; parse it with `parseRM` / let the action do it. */
export function MoneyInput(props: Omit<ComponentProps<"input">, "type">) {
  return (
    <InputGroup>
      <InputGroupAddon>RM</InputGroupAddon>
      <InputGroupInput inputMode="decimal" autoComplete="off" placeholder="0.00" {...props} className="tabular-nums" />
    </InputGroup>
  );
}
