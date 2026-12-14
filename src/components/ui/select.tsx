import type { ComponentPropsWithRef } from "react";

type SelectProps = ComponentPropsWithRef<"select"> & {
  variant?: "default" | "compact" | "language";
};

/** Native semantics, events and refs; shared presentation for every dropdown. */
export function Select({ variant = "default", className, ...props }: SelectProps) {
  return (
    <select
      {...props}
      className={["ui-select", variant !== "default" && `ui-select--${variant}`, className].filter(Boolean).join(" ")}
    />
  );
}
