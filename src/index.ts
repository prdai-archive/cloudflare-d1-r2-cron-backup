import Cloudflare from "cloudflare";
import type { Env } from "./types";
import { createD1, exportD1, getD1, listD1s } from "./services/d1";
import { DatabaseListResponsesV4PagePaginationArray } from "cloudflare/resources/d1.mjs";
import type { DatabaseListResponse } from "cloudflare/resources/d1.mjs";
import pino from "pino";
import type { D1 } from "cloudflare/resources/d1/d1.mjs";
const logger = pino.pino();

const getOrCreateBackupD1 = async (
  client: Cloudflare,
  env: Env,
  d1BackingUp: D1,
): Promise<D1 | DatabaseListResponse | undefined | null> => {
  const rawRetrivedD1s = await listD1s(client, env);
  const d1BackupUpName = `${d1BackingUp.name}-backup`;
  logger.info(d1BackupUpName);
  if (!(rawRetrivedD1s instanceof DatabaseListResponsesV4PagePaginationArray)) {
    return null;
  }
  const retrivedD1s = rawRetrivedD1s.result;
  const existingBackupMatch = retrivedD1s.filter(
    (d1Details: DatabaseListResponse) => {
      logger.info(d1Details.name === d1BackupUpName, d1Details.name);
      if (d1Details.name === d1BackupUpName) {
        return d1Details;
      }
      logger.debug(`retrived d1: ${d1Details}`);
    },
  );
  console.log(existingBackupMatch);
  if (existingBackupMatch.length !== 0) {
    logger.info("found already existing backup match");
    return existingBackupMatch[0];
  }
  logger.info("already existing backup match not found, creating backup d1 db");
  return await createD1(client, env, d1BackupUpName);
};

const getSignedUrlOfD1Content = async (
  client: Cloudflare,
  env: Env,
): Promise<string | null> => {
  let gotSignedUrl: boolean = false;
  let polling_id = null;
  let signedUrl = null;

  while (!gotSignedUrl) {
    let exportResponse = await exportD1(
      client,
      env,
      env.CLOUDFLARE_D1_ID,
      polling_id,
    );
    polling_id = exportResponse.at_bookmark;
    logger.debug(exportResponse);
    if (!exportResponse.result) {
      continue;
    }
    logger.info(
      `result returned after polling, signed url: ${exportResponse.result.signed_url}`,
    );
    signedUrl = exportResponse.result.signed_url;
    gotSignedUrl = true;
  }
  return signedUrl ?? null;
};

export default {
  async scheduled(_: ScheduledController, env: Env, __: ExecutionContext) {
    const client = new Cloudflare({
      apiToken: env.CLOUDFLARE_API_TOKEN,
    });
    const d1SignedUrl = await getSignedUrlOfD1Content(client, env);
    logger.info(d1SignedUrl);
    const d1Details = await getD1(client, env, env.CLOUDFLARE_D1_ID);
    logger.info(d1Details);
    const backUpD1 = await getOrCreateBackupD1(client, env, d1Details);
    console.log(backUpD1);
  },
};
