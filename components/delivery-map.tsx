"use client";


import { useEffect } from "react";
import L from "leaflet";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

export type MapPosition = { lat: number; lng: number };
export type MapFocusRequest = MapPosition & { id: number };
export type MapPickSource = "click" | "drag";

const DEFAULT_CENTER: [number, number] = [22.5937, 78.9629];
const DEFAULT_ZOOM = 5;
const SELECTED_ZOOM = 16;

// Next.js serves Leaflet's marker images from bundled hashed URLs, so point
// the default icon at those instead of relying on Leaflet's relative paths.
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })
  ._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x.src,
  iconUrl: markerIcon.src,
  shadowUrl: markerShadow.src,
});

type DeliveryMapProps = {
  position: MapPosition;
  focusRequest: MapFocusRequest | null;
  onPick: (position: MapPosition, source: MapPickSource) => void;
};

function MapFocus({ focusRequest }: { focusRequest: MapFocusRequest | null }) {
  const map = useMap();

  useEffect(() => {
    if (!focusRequest) return;
    map.flyTo(
      [focusRequest.lat, focusRequest.lng],
      Math.max(map.getZoom(), SELECTED_ZOOM),
      { animate: true, duration: 0.75 },
    );
  }, [focusRequest, map]);

  return null;
}

function MapClickHandler({
  onPick,
}: {
  onPick: DeliveryMapProps["onPick"];
}) {
  useMapEvents({
    click(event) {
      onPick({ lat: event.latlng.lat, lng: event.latlng.lng }, "click");
    },
  });
  return null;
}

export default function DeliveryMap({
  position,
  focusRequest,
  onPick,
}: DeliveryMapProps) {
  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={DEFAULT_ZOOM}
      scrollWheelZoom={false}
      className="h-full w-full"
      style={{ backgroundColor: "#1a140e", fontFamily: "inherit" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapClickHandler onPick={onPick} />
      <MapFocus focusRequest={focusRequest} />
      <Marker
        position={[position.lat, position.lng]}
        draggable
        eventHandlers={{
          dragend(event) {
            const marker = event.target as L.Marker;
            const latlng = marker.getLatLng();
            onPick({ lat: latlng.lat, lng: latlng.lng }, "drag");
          },
        }}
      />
    </MapContainer>
  );
}
