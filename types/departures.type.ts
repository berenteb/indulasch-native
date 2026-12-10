export type DepartureDto = {
  departures: Departure[];
};

export type Departure = {
  type: string;
  style: Style;
  headsign: string;
  scheduled: number;
  predicted: number;
  alert: string[] | undefined;
  isDelayed: boolean;
  departureText: string;
  tripId: string;
  stopId: string;
  stopName: string;
};

/** The current departure of a specific trip from a specific stop. Times are in seconds, `fetchedAt` in ms. */
export type TripDeparture = {
  scheduled: number;
  predicted: number;
  isDelayed: boolean;
  fetchedAt: number;
};

export interface Style {
  color: string;
  icon: Icon;
  vehicleIcon: VehicleIcon;
}

export interface Icon {
  type: string;
  text: string;
  textColor: string;
}

export interface VehicleIcon {
  name: string;
}

export const VehicleIcons = {
  TRAM: 'tram',
  BUS: 'bus',
  SUBWAY: 'subway',
  TROLLEYBUS: 'trolleybus',
  NIGHT_BUS: 'night-bus',
  SUBURBAN_RAILWAY: 'suburban-railway',
  FERRY: 'ferry',
  CHAIRLIFT: 'chairlift',
  SIKLO: 'siklo',
  AIRPLANE: 'airplane',
  RAIL: 'rail',
};
