import {HeadersInit} from 'node-fetch';
import {handleResponse} from '../../helpers/handleResponse';
import {Currency} from '../../types/currency';
import {ExchangeRateResponse, SwingCentralResponse} from '../../types/exchange-rate-response';
import {ApiRequest, HttpMethod} from './api-request';
import {ExchangeApiRequestInterface} from './exchange-api-request-interface';

export abstract class SwingCentralApiRequest extends ApiRequest implements ExchangeApiRequestInterface {
  protected endPoint: string = '/';

  public async getRates(from: Currency, to: Currency): Promise<ExchangeRateResponse|undefined> {
    const data = <SwingCentralResponse> await this
      .request<SwingCentralResponse>(this.endPoint, HttpMethod.GET)
      .then(handleResponse);

    // This API always quotes against USD, which is therefore absent from the payload
    data[Currency.USD] = {bid: 1, ask: 1};

    const rate = data[to]?.ask / data[from]?.ask;

    if (typeof rate !== 'number' || !isFinite(rate)) {
      throw new Error(`Swing Exchange Central does not quote ${from}/${to}.`);
    }

    return {
      from,
      to,
      rate,
      timestamp: data.time
    };
  }

  protected getHeaders(): HeadersInit {
    const authHeaders = {
      'X-APIKEY': 'SWING' // typically, this should live in an .env
    };

    return {...authHeaders, ...super.getHeaders()};
  }
}
