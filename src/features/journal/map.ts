import config from '../../../.cloudbase/project.json';
import type { Poi } from './model';

interface MapInstance {
  destroy(): void;
  add(markers: unknown[]): void;
  remove(markers: unknown[]): void;
  setZoomAndCenter(zoom: number, center: [number, number]): void;
  on(event: string, callback: (event: { lnglat: { getLat(): number; getLng(): number } }) => void): void;
}
interface MapApi {
  Map: new (el: HTMLElement, options: object) => MapInstance;
  Marker: new (options: object) => { on(event: string, callback: () => void): void };
}

let loading: Promise<MapApi> | undefined;

export function openMapLibrary() {
  if (loading) return loading;
  if (!config.amapWebKey || !config.amapServiceHost) return Promise.reject(new Error('地图服务尚未配置。'));
  const windowMap = window as Window & { AMap?: MapApi; _AMapSecurityConfig?: { serviceHost: string } };
  if (windowMap.AMap) return Promise.resolve(windowMap.AMap);
  windowMap._AMapSecurityConfig = { serviceHost: config.amapServiceHost };
  loading = new Promise<MapApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(config.amapWebKey)}`;
    script.async = true;
    script.onload = () => windowMap.AMap ? resolve(windowMap.AMap) : reject(new Error('地图加载失败。'));
    script.onerror = () => { script.remove(); reject(new Error('地图加载失败。')); };
    document.head.append(script);
  }).catch((reason) => { loading = undefined; throw reason; });
  return loading;
}

export const china = { lng: 104, lat: 35 };
export type Location = Pick<Poi, 'lat' | 'lng'>;
export type { MapApi, MapInstance };
