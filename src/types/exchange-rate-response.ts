import {Currency} from './currency';

export type ExchangeRateResponse = {
  from: Currency;
  to: Currency;
  rate: number;
  timestamp: number;
}

export type FederalInstituteResponse = {
  base: Currency;
  target: Currency;
  rate: number;
  timestamp: number;
}

export type SwingCentralResponse = {
  [key in Currency]: {
    bid: number;
    ask: number;
  };
} & {time: number};
