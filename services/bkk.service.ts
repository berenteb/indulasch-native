import axios from 'axios';
import { decode } from 'html-entities';

import { API_KEY, API_URL } from '../config/configuration';
import { BkkApiDto, DeparturesData, TripDetailsData } from '../types/bkk.type';
import { Departure, DepartureDto, TripDeparture } from '../types/departures.type';

export class BkkService {
  async getDepartures(lat: string, lon: string, radius: number, limit: number) {
    const apiData = await this.getDeparturesApiData(lat, lon, radius, limit);

    const apiResponse: DepartureDto = { departures: [] };

    try {
      const { list, references } = apiData.data;
      list?.forEach(({ stopTimes, headsign, routeId }) => {
        stopTimes?.forEach(({ departureTime, predictedDepartureTime, alertIds, tripId, stopId }) => {
          const departure: Departure = {
            type: references.routes[routeId].type,
            style: references.routes[routeId].style,
            headsign: headsign,
            scheduled: departureTime,
            predicted: predictedDepartureTime || departureTime,
            alert: alertIds?.map((id) =>
              decode(
                references.alerts[id].description.translations.hu.replace(/(\n)+/g, ' ').replace(/<\/?[^>]+(>|$)/g, '')
              )
            ),
            isDelayed: (predictedDepartureTime || departureTime) - departureTime > 180,
            departureText: '',
            tripId: tripId,
            stopId: stopId,
            stopName: references.stops[stopId]?.name ?? '',
          };
          const minutes = Math.floor((departure.predicted * 1000 - Date.now()) / 60000);

          departure.departureText = minutes < 1 ? 'azonnal indul' : minutes + ' perc';
          apiResponse.departures.push(departure);
        });
      });
    } catch (e) {
      throw e;
    }
    return apiResponse;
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
