import {handleResponse} from '../../helpers/handleResponse';
import {Currency} from '../../types/currency';
import {ExchangeRateResponse, FederalInstituteResponse} from '../../types/exchange-rate-response';
import {ApiRequest, HttpMethod} from './api-request';
import {ExchangeApiRequestInterface} from './exchange-api-request-interface';

export class FederalInstituteApiRequest extends ApiRequest implements ExchangeApiRequestInterface {
  protected baseUrl: string = 'https://federal-institute.sandbox.swing.dev/';

  public async getRates(from: Currency, to: Currency): Promise<ExchangeRateResponse|undefined> {
    const data = <FederalInstituteResponse> await this
      .request<FederalInstituteResponse>('/rates/', HttpMethod.GET, {base: from, target: to})
      .then(handleResponse);

    if (typeof data.rate !== 'number' || !isFinite(data.rate)) {
      throw new Error('Federal SwingDev Institute returned an unusable rate.');
    }

    return {
      from,
      to,
      rate: data.rate,
      timestamp: data.timestamp
    };
  }
}
