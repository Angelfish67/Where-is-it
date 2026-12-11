import { TestBed } from '@angular/core/testing';

import { GeocodeService } from './geocode.service';

function feature(lng: number, lat: number, properties: Record<string, string>): unknown {
  return { geometry: { coordinates: [lng, lat] }, properties };
}

describe('GeocodeService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let service: GeocodeService;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    service = TestBed.inject(GeocodeService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const respond = (features: unknown[]): void => {
    fetchMock.mockResolvedValue({ ok: true, json: () => Promise.resolve({ features }) });
  };

  it('asks Photon for 5 results near the user', async () => {
    respond([]);
    await service.search('Bahnhofplatz', { lat: 46.94797, lng: 7.44743 });
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.origin + url.pathname).toBe('https://photon.komoot.io/api/');
    expect(url.searchParams.get('q')).toBe('Bahnhofplatz');
    expect(url.searchParams.get('limit')).toBe('5');
    expect(url.searchParams.get('lat')).toBe('46.948');
    expect(url.searchParams.get('lon')).toBe('7.447');
  });

  it('turns results into places with title and detail', async () => {
    respond([
      feature(7.4391, 46.9481, {
        name: 'Bern Bahnhof',
        street: 'Bahnhofplatz',
        housenumber: '10',
        postcode: '3011',
        city: 'Bern',
        country: 'Switzerland',
      }),
      feature(8.54, 47.378, {
        street: 'Museumstrasse',
        housenumber: '1',
        postcode: '8001',
        city: 'Zürich',
        country: 'Switzerland',
      }),
      feature(8.2, 46.8, { city: 'Luzern', country: 'Switzerland' }),
      feature(1, 2, {}),
    ]);
    const places = await service.search('x');
    expect(places).toEqual([
      { lat: 46.9481, lng: 7.4391, title: 'Bern Bahnhof', detail: 'Bahnhofplatz 10, 3011 Bern, Switzerland' },
      { lat: 47.378, lng: 8.54, title: 'Museumstrasse 1', detail: '8001 Zürich, Switzerland' },
      { lat: 46.8, lng: 8.2, title: 'Luzern', detail: 'Switzerland' },
      { lat: 2, lng: 1, title: 'Unnamed place', detail: '' },
    ]);
  });

  it('cancels the previous search when a new one starts', async () => {
    respond([]);
    void service.search('Ber');
    void service.search('Bern');
    const first = fetchMock.mock.calls[0][1] as RequestInit;
    const second = fetchMock.mock.calls[1][1] as RequestInit;
    expect(first.signal?.aborted).toBe(true);
    expect(second.signal?.aborted).toBe(false);
  });

  it('reports when the search service is down', async () => {
    fetchMock.mockResolvedValue({ ok: false });
    await expect(service.search('Bern')).rejects.toThrow('Address search is not available right now');
  });
});
