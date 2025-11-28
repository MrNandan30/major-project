import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, API } from "@/App";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import axios from "axios";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  ArrowLeft, Building2, MapPin, Phone, Navigation, Store, Filter
} from "lucide-react";

// Fix for default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom hospital icon
const hospitalIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="#0d9488" stroke="white" stroke-width="2">
      <path d="M3 21h18"/>
      <path d="M9 8h1"/>
      <path d="M9 12h1"/>
      <path d="M9 16h1"/>
      <path d="M14 8h1"/>
      <path d="M14 12h1"/>
      <path d="M14 16h1"/>
      <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/>
    </svg>
  `),
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

// Custom pharmacy icon
const pharmacyIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="#10b981" stroke="white" stroke-width="2">
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
    </svg>
  `),
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -28],
});

// User location icon
const userIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="#3b82f6" stroke="white" stroke-width="2">
      <circle cx="12" cy="12" r="10"/>
      <circle cx="12" cy="12" r="3" fill="white"/>
    </svg>
  `),
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const RecenterMap = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.setView(position, 13);
    }
  }, [position, map]);
  return null;
};

const MapsPage = () => {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [hospitals, setHospitals] = useState([]);
  const [stores, setStores] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [filter, setFilter] = useState("all"); // all, hospitals, stores
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [mapCenter, setMapCenter] = useState([40.7128, -74.0060]); // Default to NYC

  useEffect(() => {
    fetchData();
    getUserLocation();
  }, []);

  const fetchData = async () => {
    try {
      const [hospRes, storeRes] = await Promise.all([
        axios.get(`${API}/hospitals`),
        axios.get(`${API}/medical-stores`)
      ]);
      setHospitals(hospRes.data);
      setStores(storeRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = [position.coords.latitude, position.coords.longitude];
          setUserLocation(loc);
          setMapCenter(loc);
        },
        () => {
          toast.info("Using default location");
        }
      );
    }
  };

  const filteredHospitals = filter === "stores" ? [] : hospitals;
  const filteredStores = filter === "hospitals" ? [] : stores;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-[1000]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate(`/${user?.role || 'patient'}`)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <h1 className="text-xl font-bold text-slate-800">Healthcare Map</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={filter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("all")}
              className={filter === "all" ? "bg-teal-600 hover:bg-teal-700" : ""}
            >
              All
            </Button>
            <Button
              variant={filter === "hospitals" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("hospitals")}
              className={filter === "hospitals" ? "bg-teal-600 hover:bg-teal-700" : ""}
            >
              <Building2 className="w-4 h-4 mr-1" />
              Hospitals
            </Button>
            <Button
              variant={filter === "stores" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter("stores")}
              className={filter === "stores" ? "bg-green-600 hover:bg-green-700" : ""}
            >
              <Store className="w-4 h-4 mr-1" />
              Pharmacies
            </Button>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-73px)]">
        {/* Map */}
        <div className="flex-1">
          <MapContainer
            center={mapCenter}
            zoom={12}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <RecenterMap position={userLocation} />
            
            {/* User Location */}
            {userLocation && (
              <Marker position={userLocation} icon={userIcon}>
                <Popup>Your Location</Popup>
              </Marker>
            )}

            {/* Hospitals */}
            {filteredHospitals.map((hospital) => (
              <Marker
                key={hospital.id}
                position={[hospital.latitude, hospital.longitude]}
                icon={hospitalIcon}
                eventHandlers={{
                  click: () => setSelectedPlace({ ...hospital, type: 'hospital' })
                }}
              >
                <Popup>
                  <div className="p-2">
                    <p className="font-semibold">{hospital.name}</p>
                    <p className="text-sm text-slate-500">{hospital.address}</p>
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Medical Stores */}
            {filteredStores.map((store) => (
              <Marker
                key={store.id}
                position={[store.latitude, store.longitude]}
                icon={pharmacyIcon}
                eventHandlers={{
                  click: () => setSelectedPlace({ ...store, type: 'store' })
                }}
              >
                <Popup>
                  <div className="p-2">
                    <p className="font-semibold">{store.name}</p>
                    <p className="text-sm text-slate-500">{store.address}</p>
                    {store.open_24h && (
                      <span className="text-xs text-green-600 font-medium">Open 24/7</span>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        {/* Sidebar */}
        <div className="w-80 bg-white border-l border-slate-200 overflow-y-auto">
          {selectedPlace ? (
            <div className="p-4 animate-fade-in">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedPlace(null)}
                className="mb-4"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to list
              </Button>

              <div className={`p-4 rounded-xl mb-4 ${
                selectedPlace.type === 'hospital' 
                  ? 'bg-teal-50 border border-teal-100' 
                  : 'bg-green-50 border border-green-100'
              }`}>
                <div className="flex items-center gap-2 mb-2">
                  {selectedPlace.type === 'hospital' 
                    ? <Building2 className="w-5 h-5 text-teal-600" />
                    : <Store className="w-5 h-5 text-green-600" />
                  }
                  <span className="text-sm text-slate-500 capitalize">{selectedPlace.type}</span>
                </div>
                <h3 className="text-lg font-semibold text-slate-800">{selectedPlace.name}</h3>
                <p className="text-sm text-slate-600 flex items-center gap-1 mt-2">
                  <MapPin className="w-4 h-4" />
                  {selectedPlace.address}
                </p>
                <p className="text-sm text-slate-600 flex items-center gap-1 mt-1">
                  <Phone className="w-4 h-4" />
                  {selectedPlace.phone}
                </p>
              </div>

              {selectedPlace.type === 'hospital' && (
                <>
                  {selectedPlace.specialties?.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm font-medium text-slate-700 mb-2">Specialties</p>
                      <div className="flex flex-wrap gap-1">
                        {selectedPlace.specialties.map((s, i) => (
                          <span key={i} className="px-2 py-1 bg-slate-100 rounded text-xs text-slate-600">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="p-3 rounded-lg bg-slate-50">
                      <p className="text-xs text-slate-500">Available Beds</p>
                      <p className="text-xl font-bold text-slate-800">
                        {selectedPlace.available_beds}/{selectedPlace.total_beds}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-red-50">
                      <p className="text-xs text-slate-500">ICU Beds</p>
                      <p className="text-xl font-bold text-red-600">
                        {selectedPlace.available_icu}/{selectedPlace.icu_beds}
                      </p>
                    </div>
                  </div>

                  {user?.role === 'patient' && (
                    <Button
                      className="w-full bg-teal-600 hover:bg-teal-700"
                      onClick={() => navigate('/book-appointment')}
                      data-testid="book-from-map-btn"
                    >
                      Book Appointment
                    </Button>
                  )}
                </>
              )}

              {selectedPlace.type === 'store' && selectedPlace.open_24h && (
                <div className="p-3 rounded-lg bg-green-50 border border-green-100 text-center">
                  <span className="text-green-700 font-medium">Open 24 Hours</span>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4">
              <h3 className="font-semibold text-slate-800 mb-4">Nearby Places</h3>
              <div className="space-y-3">
                {filteredHospitals.map((hospital) => (
                  <Card
                    key={hospital.id}
                    className="cursor-pointer hover:shadow-md transition-shadow border-l-4 border-l-teal-500"
                    onClick={() => {
                      setSelectedPlace({ ...hospital, type: 'hospital' });
                      setMapCenter([hospital.latitude, hospital.longitude]);
                    }}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start gap-2">
                        <Building2 className="w-4 h-4 text-teal-600 mt-1" />
                        <div>
                          <p className="font-medium text-slate-800 text-sm">{hospital.name}</p>
                          <p className="text-xs text-slate-500">{hospital.address}</p>
                          {hospital.distance && (
                            <span className="text-xs text-teal-600">{hospital.distance} km</span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {filteredStores.map((store) => (
                  <Card
                    key={store.id}
                    className="cursor-pointer hover:shadow-md transition-shadow border-l-4 border-l-green-500"
                    onClick={() => {
                      setSelectedPlace({ ...store, type: 'store' });
                      setMapCenter([store.latitude, store.longitude]);
                    }}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-start gap-2">
                        <Store className="w-4 h-4 text-green-600 mt-1" />
                        <div>
                          <p className="font-medium text-slate-800 text-sm">{store.name}</p>
                          <p className="text-xs text-slate-500">{store.address}</p>
                          {store.open_24h && (
                            <span className="text-xs text-green-600">Open 24/7</span>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MapsPage;
