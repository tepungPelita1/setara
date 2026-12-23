import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import type { Occupant } from "@/lib/data/types";
import { initials, occupantColor } from "@/lib/occupants";
import { cn } from "@/lib/utils";

/** Initials on the occupant's fixed colour. Decorative: show the name next to it. */
export function OccupantAvatar({ occupant, size = "lg", className }: {
  occupant: Pick<Occupant, "fullName" | "displayOrder">; size?: "sm" | "default" | "lg"; className?: string;
}) {
  return (
    <Avatar size={size} className={className} aria-hidden="true">
      <AvatarFallback
        className={cn("font-bold text-white", size === "lg" ? "text-sm" : "text-xs")}
        style={{ background: occupantColor(occupant.displayOrder) }}
      >
        {initials(occupant.fullName)}
      </AvatarFallback>
    </Avatar>
  );
}
