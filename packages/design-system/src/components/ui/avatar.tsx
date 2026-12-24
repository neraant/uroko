import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import { cn } from "@workspace/design-system/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const avatarVariants = cva(
  "inline-flex size-8 shrink-0 items-center justify-center overflow-hidden align-middle text-xs font-semibold select-none",
  {
    variants: {
      variant: {
        default: "rounded-full bg-muted text-muted-foreground",
        coral: "rounded-full bg-coral text-ink",
        sun: "rounded-full bg-sun text-ink",
        mint: "rounded-full bg-mint text-ink",
        sky: "rounded-full bg-sky text-ink",
        pink: "rounded-full bg-pink text-ink",
        brand: "rounded-lg bg-illustration-water text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Avatar({
  className,
  variant = "default",
  ...props
}: AvatarPrimitive.Root.Props & VariantProps<typeof avatarVariants>) {
  return <AvatarPrimitive.Root data-slot="avatar" className={cn(avatarVariants({ variant }), className)} {...props} />;
}

function AvatarImage({ className, ...props }: AvatarPrimitive.Image.Props) {
  return (
    <AvatarPrimitive.Image data-slot="avatar-image" className={cn("size-full object-cover", className)} {...props} />
  );
}

function AvatarFallback({ className, ...props }: AvatarPrimitive.Fallback.Props) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn("flex size-full items-center justify-center rounded-[inherit] bg-inherit text-inherit", className)}
      {...props}
    />
  );
}

export { Avatar, AvatarFallback, AvatarImage };
