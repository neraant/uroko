import type { RealtimePortType } from "#src/shared/service/realtime/realtime.port";

export class NotificationPublisher {
  constructor(private readonly realtime: Pick<RealtimePortType, "publish">) {}

  async publishChange(userId: string): Promise<void> {
    await this.realtime.publish(`user:${userId}`, { type: "notification.changed" });
  }
}
