import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { devMailListSchema } from "@workspace/contract/dev-mail/dev-mail.schema";
import { NetworkError } from "@/shared/error/network.error";

const API_PATH = "/api/dev-mail";

async function request(method: "GET" | "POST"): Promise<Response> {
  const response = await fetch(API_PATH, { method }).catch(() => {
    throw new NetworkError();
  });
  if (!response.ok) {
    throw new Error(`The mailbox answered ${response.status}`);
  }
  return response;
}

export const devMailQuery = queryOptions({
  queryKey: ["dev-mail"],
  queryFn: async () => devMailListSchema.parse(await (await request("GET")).json()),
  staleTime: 0,
});

export const addSamplesMutation = mutationOptions({ mutationFn: () => request("POST") });
