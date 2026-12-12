import { PageHeader } from "@/components/shared";
import { TrafficMapExplorer } from "@/components/traffic-map-explorer";

export default function MapPage() {
  return <>
    <PageHeader title="Interactive traffic map" description="OpenStreetMap view of the Mall Boemi Kedaton study area. Only verified road-segment points are plotted. Traffic statuses come from stored observations, not a live feed." />
    <TrafficMapExplorer />
  </>;
}
