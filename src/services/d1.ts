import Cloudflare from "cloudflare";
import type { DatabaseExportResponse } from "cloudflare/src/resources/d1.js";
import type { D1 } from "cloudflare/resources/d1/d1.mjs";
import type {
  DatabaseListResponse,
  DatabaseListResponsesV4PagePaginationArray,
} from "cloudflare/resources/d1.mjs";

export const exportD1 = async (
  client: Cloudflare,
  env: Env,
  d1Id: string,
  current_bookmark: string | null = null,
): Promise<DatabaseExportResponse> => {
  return await client.d1.database.export(d1Id, {
    account_id: env.CLOUDFLARE_ACCOUNT_ID,
    output_format: "polling",
    current_bookmark: current_bookmark ?? undefined,
  });
};

export const getD1 = async (
  client: Cloudflare,
  env: Env,
  d1Id: string,
): Promise<D1> => {
  return await client.d1.database.get(d1Id, {
    account_id: env.CLOUDFLARE_ACCOUNT_ID,
  });
};

export const listD1s = async (
  client: Cloudflare,
  env: Env,
): Promise<
  DatabaseListResponse | DatabaseListResponsesV4PagePaginationArray
> => {
  return await client.d1.database.list({
    account_id: env.CLOUDFLARE_ACCOUNT_ID,
  });
};

export const createD1 = async (
  client: Cloudflare,
  env: Env,
  d1Name: string,
): Promise<D1> => {
  return await client.d1.database.create({
    account_id: env.CLOUDFLARE_ACCOUNT_ID,
    name: d1Name,
  });
};
