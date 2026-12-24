import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { cn } from "@workspace/design-system/lib/utils";

function Tabs({ className, ...props }: TabsPrimitive.Root.Props) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("flex flex-col gap-4", className)} {...props} />;
}

function TabsList({ className, children, ...props }: TabsPrimitive.List.Props) {
  return (
    <div className="-m-1.5 max-w-full overflow-x-auto p-1.5">
      <TabsPrimitive.List
        data-slot="tabs-list"
        className={cn("relative isolate flex w-max gap-1 rounded-xl bg-muted p-1", className)}
        {...props}
      >
        {children}
        <TabsPrimitive.Indicator className="absolute top-(--active-tab-top) left-(--active-tab-left) -z-1 h-(--active-tab-height) w-(--active-tab-width) rounded-lg bg-card shadow-[0_var(--press-depth)_0_0_var(--border)] transition-[left,width] duration-200" />
      </TabsPrimitive.List>
    </div>
  );
}

function TabsTrigger({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-semibold whitespace-nowrap text-muted-foreground focus-ring transition-colors hover:text-foreground data-active:text-primary data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return <TabsPrimitive.Panel data-slot="tabs-content" className={cn("rounded-lg focus-ring", className)} {...props} />;
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
