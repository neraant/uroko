import { CallErrors } from "#src/module/call/domain/call.error";
import { VideoUnavailableError } from "#src/shared/service/video/video.port";

export async function withVideo<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    throw error instanceof VideoUnavailableError ? CallErrors.videoUnavailable(error) : error;
  }
}
