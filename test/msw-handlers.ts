import { http, HttpResponse } from 'msw';

export const baseUrl = 'http://test.local/api';

export const defaultHandlers = [
  http.get(`${baseUrl}/test-cases`, () =>
    HttpResponse.json({ items: [], nextCursor: null }),
  ),
  http.get(`${baseUrl}/catalog/models`, () =>
    HttpResponse.json({ providers: [] }),
  ),
];
