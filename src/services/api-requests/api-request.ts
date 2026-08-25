import nodeFetch, {HeadersInit, RequestInit, Response} from 'node-fetch';
import {URL, URLSearchParams} from 'url';

// Use an enum for easier ide-completion in code calling this
export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
  PATCH = 'PATCH',
  PUT = 'PUT',
  DELETE = 'DELETE',
  OPTIONS = 'OPTIONS',
  HEAD = 'HEAD'
}

export declare interface SpecifiedResponse<T> extends Response {
  json(): Promise<T>;
}

type HttpMethodWithOutBody = HttpMethod.GET | HttpMethod.OPTIONS | HttpMethod.HEAD;
type HttpMethodWithBody = Exclude<HttpMethod, HttpMethodWithOutBody>;
// tslint:disable-next-line:no-any
export type BodyQuery = Record<string, any>;

const METHODS_WITHOUT_BODY: HttpMethod[] = [HttpMethod.GET, HttpMethod.OPTIONS, HttpMethod.HEAD];

const shouldHaveBody = (method: HttpMethod): method is HttpMethodWithBody => {
  return METHODS_WITHOUT_BODY.indexOf(method) === -1;
}

export abstract class ApiRequest {
  protected abstract baseUrl: string;

  /**
   * Upstream providers are unreliable, so a single attempt is never allowed to
   * eat the whole response budget - it is aborted and the next provider is tried.
   */
  protected timeoutMs: number = 350;

  // tslint:disable-next-line:max-line-length
  protected async request<T>(endPoint: string, method: HttpMethod = HttpMethod.GET, bodyQuery?: BodyQuery): Promise<SpecifiedResponse<T>> {
    let url: URL;
    let body: string|undefined;

    const headers = this.getHeaders();

    if (shouldHaveBody(method)) {
      url = new URL(endPoint, this.baseUrl);
      body = JSON.stringify(bodyQuery);
    } else if (bodyQuery) {
      const query = new URLSearchParams(bodyQuery);
      url = new URL(`${endPoint.replace(/\/$/, '')}?${query.toString()}`, this.baseUrl);
    } else {
      url = new URL(endPoint, this.baseUrl);
    }

    const fetch = await this.getFetch();
    // @types/node 14 predates the global AbortController typings
    // tslint:disable-next-line:no-any
    const controller = new (<any>globalThis).AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      // tslint:disable-next-line:no-any
      const init: RequestInit = <any>{body, headers, method, signal: controller.signal};

      return <SpecifiedResponse<T>> await fetch(url.toString(), init);
    } finally {
      clearTimeout(timeout);
    }
  }

  protected getHeaders(): HeadersInit {
    return {
      'content-type': 'application/json',
      accept: 'application/json'
    };
  }

  /**
   * Better testability
   * @protected
   */
  protected async getFetch(): Promise<typeof nodeFetch> {
    return nodeFetch;
  }
}
