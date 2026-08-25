import {SlidingWindowRateLimit} from '../../helpers/rate-limit';
import {BodyQuery, HttpMethod, SpecifiedResponse} from './api-request';
import {SwingCentralApiRequest} from './swing-central-api-request';

export class SwingCentralV2ApiRequest extends SwingCentralApiRequest {
  protected baseUrl: string = 'https://central-bank.sandbox.swing.dev/exchange/v2/';

  // The provider blocks us past 10 requests per minute, so we stay one call below that
  private rateLimit: SlidingWindowRateLimit = new SlidingWindowRateLimit(9, 60_000);

  // tslint:disable-next-line:max-line-length
  protected async request<T>(endPoint: string, method: HttpMethod = HttpMethod.GET, bodyQuery?: BodyQuery): Promise<SpecifiedResponse<T>> {
    if (!this.rateLimit.canRequest()) {
      throw new Error('Swing Exchange Central v2 rate-limit reached.');
    }
    this.rateLimit.makeRequest();

    return super.request<T>(endPoint, method, bodyQuery);
  }
}
