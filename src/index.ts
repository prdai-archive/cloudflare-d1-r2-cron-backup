import Cloudflare from "cloudflare";
import type { Env } from "./types";
import { exportD1, listD1s } from "./services/d1";
import { DatabaseListResponsesV4PagePaginationArray } from "cloudflare/resources/d1.mjs";
import type { DatabaseListResponse } from "cloudflare/resources/d1.mjs";
import pino from "pino";
const logger = pino.pino();
const D1_ID = "<your-d1-database-id>";
export default {
  async scheduled(_: ScheduledController, env: Env, __: ExecutionContext) {
    const client = new Cloudflare({
      apiToken: env.CLOUDFLARE_API_TOKEN,
    });
    let exportResponse = await exportD1(client, env, D1_ID);
    let current_bookmark = exportResponse.at_bookmark;
    let signedUrl = null;

    while (exportResponse.result === undefined) {
      let exportResponse = await exportD1(client, env, D1_ID, current_bookmark);
      logger.debug(exportResponse);
      if (exportResponse.result) {
        logger.info(
          `result returned after polling, signed url: ${exportResponse.result.signed_url}`,
        );
        signedUrl = exportResponse.result.signed_url;
        break;
      }
    }

    const retrivedD1s = await listD1s(client, env);
    if (!(retrivedD1s instanceof DatabaseListResponsesV4PagePaginationArray)) {
      return;
    }
    const parsedD1s = retrivedD1s.result;
    parsedD1s.forEach((d1Details: DatabaseListResponse) => {
      if (d1Details.uuid === D1_ID) {
        const d1Dbname = d1Details.name;
      }
      logger.info(d1Details);
    });
  },
};
