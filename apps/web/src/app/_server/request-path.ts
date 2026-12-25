import { headers } from "next/headers";
import { REQUEST_PATH_HEADER } from "@/shared/routes.const";

export async function getRequestPath(): Promise<string> {
  return (await headers()).get(REQUEST_PATH_HEADER) ?? "/";
}
