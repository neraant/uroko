import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@workspace/design-system/components/ui/dialog";
import { useTranslations } from "next-intl";
import { type BusySlotDraftType, BusySlotForm } from "@/module/lesson/components/calendar/busy-slot-form";

type BusySlotDialogProps = {
  draft: BusySlotDraftType | null;
  onClose: () => void;
};

export function BusySlotDialog({ draft, onClose }: BusySlotDialogProps) {
  const t = useTranslations("lesson.busySlot");

  return (
    <Dialog open={draft !== null} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t(draft?.id ? "editTitle" : "createTitle")}</DialogTitle>
        </DialogHeader>
        {draft && <BusySlotForm draft={draft} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
