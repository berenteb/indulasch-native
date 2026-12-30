import axios from 'axios';
import { decode } from 'html-entities';

import { API_KEY, API_URL } from '../config/configuration';
import {
  BkkApiDto,
  DeparturesData,
  NearbyStopsData,
  References,
  SearchData,
  Stop,
  StopDeparturesData,
  StopTimesEntity,
  TripDetailsData,
} from '../types/bkk.type';
import { Departure, DepartureDto, TripDeparture } from '../types/departures.type';
import { StopGroup } from '../types/stops.type';

/** The API rejects requests somewhere above 200. This covers about 40 minutes at the busiest hubs. */
const STOP_DEPARTURES_FETCH_LIMIT = 100;
/** Long enough that a rarely served stop is not empty. */
const STOP_DEPARTURES_MINUTES = 180;

export class BkkService {
  async getDepartures(lat: string, lon: string, radius: number, limit: number) {
    const apiData = await this.getDeparturesApiData(lat, lon, radius, limit);

    const apiResponse: DepartureDto = { departures: [] };

    try {
      const { list, references } = apiData.data;
      list?.forEach(({ stopTimes, headsign, routeId }) => {
        stopTimes?.forEach((stopTime) => {
          apiResponse.departures.push(this.toDeparture(stopTime, headsign, routeId, references));
        });
      });
    } catch (e) {
      throw e;
    }
    return apiResponse;
  }

  /** The next departure of each line and direction from any platform of the stop group, soonest first. */
  async getStopDepartures(stopGroupId: string, limit: number): Promise<DepartureDto> {
    const { entry, references } = await this.get<StopDeparturesData>('/arrivals-and-departures-for-stop', {
      stopId: stopGroupId,
      minutesBefore: '0',
      minutesAfter: String(STOP_DEPARTURES_MINUTES),
      limit: String(STOP_DEPARTURES_FETCH_LIMIT),
      onlyDepartures: 'true',
    });

    const nextByLine = new Map<string, Departure>();
    entry.stopTimes?.forEach((stopTime) => {
      const trip = references.trips[stopTime.tripId];
      if (!trip || !references.routes[trip.routeId]) return;
      const headsign = stopTime.stopHeadsign || trip.tripHeadsign;
      const departure = this.toDeparture(stopTime, headsign, trip.routeId, references);
      const key = `${trip.routeId}|${headsign}`;
      const current = nextByLine.get(key);
      if (!current || departure.predicted < current.predicted) nextByLine.set(key, departure);
    });

    const departures = [...nextByLine.values()].sort((a, b) => a.predicted - b.predicted).slice(0, limit);
    return { departures };
  }

  async searchStops(query: string): Promise<StopGroup[]> {
    const { entry, references } = await this.get<SearchData>('/search', { query });
    const matches = (entry.stopIds ?? []).map((id) => references.stops[id]).filter((stop) => !!stop);
    return this.toStopGroups(matches, references);
  }

  async getNearbyStops(lat: string, lon: string, radius: number): Promise<StopGroup[]> {
    const { list, references } = await this.get<NearbyStopsData>('/stops-for-location', {
      lat,
      lon,
      radius: String(radius),
    });
    return this.toStopGroups(list ?? [], references);
  }

  async getTripDetails(tripId: string) {
    const apiData = await this.getTripDetailsApiData(tripId);
    return apiData.data;
  }

  /**
   * Looks up the current departure time of a trip from a given stop.
   * Returns `null` when the trip or the stop is no longer in the data, or the departure has already happened.
   * Throws on network or server errors, so callers can keep the last known state.
   */
  async getTripDeparture(tripId: string, stopId: string): Promise<TripDeparture | null> {
    let apiData: BkkApiDto<TripDetailsData>;
    try {
      apiData = await this.getTripDetailsApiData(tripId);
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 404) return null;
      throw e;
    }
    if (apiData.code === 404) return null;
    if (apiData.code !== 200) throw new Error(`BKK API error: ${apiData.code} ${apiData.text}`);

    const stopTimes = apiData.data?.entry?.stopTimes;
    if (!stopTimes) return null;

    const nowSeconds = Date.now() / 1000;
    const upcoming = stopTimes
      .filter((stopTime) => stopTime.stopId === stopId)
      .map((stopTime) => ({
        scheduled: stopTime.departureTime,
        predicted: stopTime.predictedDepartureTime || stopTime.departureTime,
      }))
      .find(({ predicted }) => predicted > nowSeconds);
    if (!upcoming) return null;

    return {
      ...upcoming,
      isDelayed: upcoming.predicted - upcoming.scheduled > 180,
      fetchedAt: Date.now(),
    };
  }

  private toDeparture(
    { departureTime, predictedDepartureTime, alertIds, tripId, stopId }: StopTimesEntity,
    headsign: string,
    routeId: string,
    references: References
  ): Departure {
    const predicted = predictedDepartureTime || departureTime;
    const minutes = Math.floor((predicted * 1000 - Date.now()) / 60000);
    return {
      type: references.routes[routeId].type,
      style: references.routes[routeId].style,
      headsign,
      scheduled: departureTime,
      predicted,
      alert: alertIds?.map((id) =>
        decode(references.alerts[id].description.translations.hu.replace(/(\n)+/g, ' ').replace(/<\/?[^>]+(>|$)/g, ''))
      ),
      isDelayed: predicted - departureTime > 180,
      departureText: minutes < 1 ? 'azonnal indul' : minutes + ' perc',
      tripId,
      stopId,
      stopName: references.stops[stopId]?.name ?? '',
    };
  }

  /**
   * Replaces platforms with the group they belong to, keeping the order. Needed because the API may match only
   * platforms: "Újbuda-központ M" finds those, but not the group, which is called "Újbuda-központ".
   */
  private toStopGroups(stops: Stop[], { stops: allStops, routes }: References): StopGroup[] {
    const known = new Map([...Object.values(allStops), ...stops].map((stop) => [stop.id, stop]));
    const groups = new Map<string, StopGroup>();
    stops.forEach((stop) => {
      let group = stop;
      let parent = known.get(stop.parentStationId ?? '');
      while (parent) {
        group = parent;
        parent = known.get(parent.parentStationId ?? '');
      }
      // Stops without any line would always show an empty list.
      if (groups.has(group.id) || !group.routeIds?.length) return;

      const lines = group.routeIds
        .map((id) => routes[id])
        .filter((route) => !!route)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((route) => route.style);
      // Tram 4 and metro 4 share the text and differ only in color.
      const uniqueLines = [...new Map(lines.map((line) => [line.icon.text + line.color, line])).values()];
      groups.set(group.id, { id: group.id, name: group.name, lat: group.lat, lon: group.lon, lines: uniqueLines });
    });
    return [...groups.values()];
  }

  /** The API can answer HTTP 200 with an error code in the body. */
  private async get<T>(path: string, params: Record<string, string>): Promise<T> {
    const { data } = await axios.get<BkkApiDto<T>>(API_URL + path, { params: { key: API_KEY, ...params } });
    if (data.code !== 200) throw new Error(`BKK API error: ${data.code} ${data.text}`);
    return data.data;
  }

  private async getDeparturesApiData(lat: string, lon: string, radius: number, limit: number) {
    const url = this.getDeparturesApiUrl(lat, lon, radius, limit).toString();

    try {
      const response = await axios.get<BkkApiDto<DeparturesData>>(url);
      return response.data;
    } catch (e) {
      throw e;
    }
  }

  private async getTripDetailsApiData(tripId: string) {
    const url = this.getTripDetailsApiUrl(tripId).toString();

    try {
      const response = await axios.get<BkkApiDto<TripDetailsData>>(url);
      return response.data;
    } catch (e) {
      throw e;
    }
  }

  private getDeparturesApiUrl(lat: string, lon: string, radius: number, limit: number) {
    const url = new URL(API_URL + '/arrivals-and-departures-for-location');
    url.searchParams.append('key', API_KEY);
    url.searchParams.append('radius', radius.toString());
    url.searchParams.append('lon', lon);
    url.searchParams.append('lat', lat);
    url.searchParams.append('clientLon', lon);
    url.searchParams.append('clientLat', lat);
    url.searchParams.append('minutesBefore', '0');
    url.searchParams.append('limit', String(limit));
    url.searchParams.append('groupLimit', '1');
    url.searchParams.append('onlyDepartures', 'true');
    return url.toString();
  }

  private getTripDetailsApiUrl(tripId: string) {
    const url = new URL(API_URL + '/trip-details');
    url.searchParams.append('key', API_KEY);
    url.searchParams.append('tripId', tripId);
    return url.toString();
  }
}
