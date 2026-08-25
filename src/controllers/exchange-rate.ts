import {Request, Response} from 'express'
import {TtlCache} from '../helpers/cache';
import {RetryingQueue} from '../helpers/queue';
import {ExchangeApiRequestInterface} from '../services/api-requests/exchange-api-request-interface';
import {Currency, isCurrency} from '../types/currency';
import {ExchangeRateResponse} from '../types/exchange-rate-response';

export type AllRequest = {
  from: Currency|undefined|string;
  to: Currency|undefined|string;
}

const FRESH_MS = 30_000;
const STALE_MS = 3_600_000;

export class ExchangeRateController {
  constructor(
    private federalInstituteApiRequest: ExchangeApiRequestInterface,
    private swingCentralV1ApiRequest: ExchangeApiRequestInterface,
    private swingCentralV2ApiRequest: ExchangeApiRequestInterface,
    private cache: TtlCache<ExchangeRateResponse> = new TtlCache<ExchangeRateResponse>(FRESH_MS, STALE_MS)
  ) {}

  public all = async (req: Request<null, null, null, AllRequest>, res: Response) => {
    const from = req.query.from;
    const to = req.query.to;

    // In a larger project, I would use a library like `zod` to fully validate input
    if (!from || !to) {
      return res.status(421).send({error: 'Please provide \'from\' and \'to\' fields'})
    }
    if (!isCurrency(from) || !isCurrency(to)) {
      return res.status(421)
        .send({error: `Invalid currency requested. Valid currencies are ${Object.values(Currency).join(', ')}`});
    }

    if (from === to) {
      return res.status(200).send(JSON.stringify({from, to, rate: 1, timestamp: Math.floor(Date.now() / 1000)}));
    }

    const key = `${from}:${to}`;

    // Recent rates are served straight from memory, which keeps the endpoint
    // fast and shields the rate-limited providers from bursts of traffic
    const fresh = this.cache.get(key);
    if (fresh) {
      return res.status(200).send(JSON.stringify(fresh));
    }

    try {
      const queue = new RetryingQueue();
      queue.push(
        [async () => this.federalInstituteApiRequest.getRates(from, to), 2],
        [async () => this.swingCentralV1ApiRequest.getRates(from, to), 1],
        [async () => this.swingCentralV2ApiRequest.getRates(from, to), 1]
      );

      const response = await queue.runUntil<ExchangeRateResponse>();

      if (response) {
        this.cache.set(key, response);

        return res.status(200).send(JSON.stringify(response));
      }

      // Every provider is down - a slightly outdated rate beats no rate at all
      const stale = this.cache.getStale(key);
      if (stale) {
        return res.status(200).send(JSON.stringify(stale));
      }

      return res.status(503)
        .send(JSON.stringify({error: 'Could not contact any exchanges. Please try again later.'}));
    } catch (e) {
      // In a larger app a more robust error logger would be written
      // as well as hooking it up to Sentry, LogRocket, DataDog, etc
      process.stderr.write(`ERROR: ${e instanceof Error ? e.message : e} \n`);

      return res.status(500).send('Internal server error!');
    }
  };
}
