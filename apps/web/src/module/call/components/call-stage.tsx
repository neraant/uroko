import { UserRole } from "@workspace/contract/auth/auth.schema";
import { cn } from "@workspace/design-system/lib/utils";
import { useTranslations } from "next-intl";
import { ParticipantMenu } from "@/module/call/components/participant-menu";
import { ParticipantTile } from "@/module/call/components/participant-tile";
import { TrackVideo } from "@/module/call/components/track-media";
import type { CallParticipantType } from "@/module/call/utils/call.connection";

type CallStageProps = { lessonId: string; participants: CallParticipantType[]; canModerate: boolean };

export function CallStage({ lessonId, participants, canModerate }: CallStageProps) {
  const t = useTranslations("call.room");
  const presenter =
    participants.find(({ screen, isYou }) => screen && !isYou) ?? participants.find(({ screen }) => screen);

  return (
    <div className={cn("grid gap-4", presenter && "@4xl:grid-cols-[minmax(0,1fr)_16rem]")}>
      {presenter?.screen && (
        <figure className="flex min-w-0 flex-col gap-2">
          <div className="aspect-video overflow-hidden rounded-2xl bg-ink">
            <TrackVideo track={presenter.screen} label={t("screen", { name: presenter.name })} isWhole />
          </div>
          <figcaption className="text-sm text-muted-foreground">
            {presenter.isYou ? t("yourScreen") : t("screen", { name: presenter.name })}
          </figcaption>
        </figure>
      )}
      <section aria-label={t("participants")}>
        <ul className={cn("grid gap-3", presenter ? "grid-cols-2 @4xl:grid-cols-1" : getColumns(participants.length))}>
          {participants.map((participant) => (
            <ParticipantTile
              key={participant.id}
              participant={participant}
              menu={
                canModerate &&
                participant.role === UserRole.Student && (
                  <ParticipantMenu lessonId={lessonId} participant={participant} />
                )
              }
            />
          ))}
        </ul>
      </section>
    </div>
  );
}

function getColumns(count: number): string {
  if (count === 1) {
    return "mx-auto max-w-3xl grid-cols-1";
  }
  if (count === 2) {
    return "group-data-split/workspace:max-md:grid-cols-2 @xl:grid-cols-2";
  }
  if (count === 3) {
    return "grid-cols-2 @4xl:grid-cols-3";
  }
  if (count === 4) {
    return "mx-auto max-w-4xl grid-cols-2";
  }
  return count <= 9 ? "grid-cols-2 @2xl:grid-cols-3" : "grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-4";
}
