"use client";

import { useLabels } from "@workspace/design-system/components/layout/labels-provider";
import { Avatar, AvatarFallback } from "@workspace/design-system/components/ui/avatar";
import { UserAvatar } from "@workspace/design-system/components/ui/user-avatar";
import { cn } from "@workspace/design-system/lib/utils";
import type { ComponentProps } from "react";

type AvatarGroupPersonType = {
  id: string;
  name: string;
  image?: string | null;
};

type AvatarGroupProps = Omit<ComponentProps<"ul">, "children"> & {
  people: AvatarGroupPersonType[];
  max?: number;
};

export function AvatarGroup({ people, max = 4, className, ...props }: AvatarGroupProps) {
  const { labels } = useLabels();
  const visible = people.length > max ? people.slice(0, max - 1) : people;
  const hiddenCount = people.length - visible.length;

  return (
    <ul
      data-slot="avatar-group"
      className={cn("flex -space-x-1 *:rounded-full *:ring-2 *:ring-card", className)}
      {...props}
    >
      {visible.map((person) => (
        <li key={person.id} className="flex" title={person.name}>
          <UserAvatar name={person.name} image={person.image} />
        </li>
      ))}
      {hiddenCount > 0 && (
        <li className="flex">
          <Avatar>
            <AvatarFallback role="img" aria-label={labels.morePeople.replace("{count}", String(hiddenCount))}>
              +{hiddenCount}
            </AvatarFallback>
          </Avatar>
        </li>
      )}
    </ul>
  );
}
