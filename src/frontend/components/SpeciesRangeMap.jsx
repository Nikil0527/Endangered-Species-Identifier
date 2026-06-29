import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";

// plots real IUCN-reported country presence (not invented locations) - green
// for current range, gray for historical/extinct-in-that-country presence
export default function SpeciesRangeMap({ countries }) {
  if (!countries?.length) return null;

  const center = countries[0].latlng;

  return (
    <MapContainer
      center={center}
      zoom={2}
      scrollWheelZoom={false}
      className="species-range-map"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      {countries.map((c) => (
        <CircleMarker
          key={c.code}
          center={c.latlng}
          radius={6}
          pathOptions={{
            color: c.presence === "Extant" ? "#388e3c" : "#9e9e9e",
            fillOpacity: 0.7,
          }}
        >
          <Popup>
            {c.name} — {c.presence}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
