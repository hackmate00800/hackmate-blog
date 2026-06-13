import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground shadow",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground shadow",
        outline: "text-foreground",
        success:
          "border-transparent bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        warning:
          "border-transparent bg-amber-500/10 text-amber-600 dark:text-amber-400",
        info: "border-transparent bg-blue-500/10 text-blue-600 dark:text-blue-400",
        draft:
          "border-transparent bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
        published:
          "border-transparent bg-green-500/10 text-green-600 dark:text-green-400",
        scheduled:
          "border-transparent bg-blue-500/10 text-blue-600 dark:text-blue-400",
        archived:
          "border-transparent bg-gray-500/10 text-gray-600 dark:text-gray-400",
        pending:
          "border-transparent bg-orange-500/10 text-orange-600 dark:text-orange-400",
        approved:
          "border-transparent bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        rejected:
          "border-transparent bg-red-500/10 text-red-600 dark:text-red-400",
        spam: "border-transparent bg-purple-500/10 text-purple-600 dark:text-purple-400",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
