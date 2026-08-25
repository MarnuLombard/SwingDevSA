import {Currency} from '../../types/currency';
import {ExchangeRateResponse} from '../../types/exchange-rate-response';

export interface ExchangeApiRequestInterface {
  getRates(from: Currency, to: Currency): Promise<ExchangeRateResponse|undefined>;
}
