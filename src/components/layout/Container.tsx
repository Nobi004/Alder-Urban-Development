import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

type ContainerProps = HTMLAttributes<HTMLDivElement>;

/** Shared editorial measure used by every section. */
export function Container({ className, ...props }: ContainerProps) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[80rem] px-6 sm:px-10 lg:px-16", className)}
      {...props}
    />
  );
}
