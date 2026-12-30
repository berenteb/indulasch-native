import { RouteStyle } from './bkk.type';

/** A named stop with all of its platforms, e.g. every tram, bus and metro stop at Újbuda-központ. */
export type StopGroup = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  /** Badges of the lines that serve it, to tell apart stops with the same name. */
  lines: RouteStyle[];
};
