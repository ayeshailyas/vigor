import { icon } from "leaflet";
import pinUrl from "leaflet/dist/images/marker-icon.png";
import pinRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

export const gymIcon = icon({
  iconUrl: pinUrl,
  iconRetinaUrl: pinRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
