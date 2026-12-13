import { createElementObject, createLayerComponent, extendContext } from "@react-leaflet/core";
import { divIcon } from "leaflet";
import { MarkerClusterGroup } from "leaflet.markercluster";

function clusterIcon(cluster) {
  return divIcon({ className: "gym-cluster", html: `<span>${cluster.getChildCount()}</span>`, iconSize: [44, 44] });
}

// Merges the <Marker>s inside it into numbered circles where they'd overlap.
// Choosing a circle zooms in to its gyms.
const GymClusters = createLayerComponent(function createClusters(props, context) {
  const group = new MarkerClusterGroup({
    iconCreateFunction: clusterIcon,
    clusterLabel: (cluster) => `${cluster.getChildCount()} gyms, zoom in`,
    maxClusterRadius: 45,
    showCoverageOnHover: false,
  });
  return createElementObject(group, extendContext(context, { layerContainer: group }));
});

export default GymClusters;
