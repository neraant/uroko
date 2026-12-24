import { Avatar, AvatarFallback, AvatarImage } from "@workspace/design-system/components/ui/avatar";
import { getInitials } from "@workspace/design-system/lib/initials";
import type { ComponentProps } from "react";

const AVATAR_COLOR = ["coral", "sun", "mint", "sky", "pink"] as const;

function getAvatarColor(name: string) {
  const sum = Array.from(name).reduce((total, letter) => total + (letter.codePointAt(0) ?? 0), 0);
  return AVATAR_COLOR[sum % AVATAR_COLOR.length];
}

type UserAvatarProps = Omit<ComponentProps<typeof Avatar>, "children" | "variant"> & {
  name: string;
  image?: string | null;
};

export function UserAvatar({ name, image, ...props }: UserAvatarProps) {
  return (
    <Avatar variant={getAvatarColor(name)} {...props}>
      {image && <AvatarImage src={image} alt={name} />}
      <AvatarFallback aria-label={name} role="img">
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
