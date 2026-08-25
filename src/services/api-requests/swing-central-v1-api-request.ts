import {SwingCentralApiRequest} from './swing-central-api-request';

export class SwingCentralV1ApiRequest extends SwingCentralApiRequest {
  protected baseUrl: string = 'https://central-bank.sandbox.swing.dev/exchange/v1/';
}
