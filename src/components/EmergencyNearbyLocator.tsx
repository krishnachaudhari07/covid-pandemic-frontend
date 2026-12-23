/// <reference types="google.maps" />
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Ambulance, Building2, Crosshair, Navigation, Search, ShieldAlert, Wind } from 'lucide-react';

type SafetyCategory = 'hospital' | 'ambulance' | 'oxygen' | 'quarantine';
type SortOrder = 'distance' | 'name';

interface LatLngPoint {
  lat: number;
  lng: number;
}

interface SafetyPlaceItem {
  id: string;
  name: string;
  address: string;
  location: LatLngPoint;
  businessStatus?: string;
  googleMapsURI?: string;
  category: SafetyCategory;
  distanceKm?: number;
}

interface RouteSummary {
  distanceKm: number;
  durationMins: number;
  destinationName: string;
}

const DEFAULT_CENTER: LatLngPoint = { lat: 18.5204, lng: 73.8567 };

const CATEGORY_META: Record<
  SafetyCategory,
  {
    label: string;
    shortLabel: string;
    helperText: string;
    queryTerm: string;
    pinBg: string;
    pinBorder: string;
    glyphText: string;
    imageSrc?: string;
    imageAlt: string;
  }
> = {
  hospital: {
    label: 'Nearby Hospitals',
    shortLabel: 'Hospital',
    helperText: 'Emergency trauma, ICU beds & viral care wards',
    queryTerm: 'hospital emergency department',
    pinBg: '#DC2626',
    pinBorder: '#991B1B',
    glyphText: 'H',
    imageSrc: '/src/assets/images/quarantine_hospital_ward_1796310603848.jpg',
    imageAlt: 'Hospital emergency care and isolation room interior',
  },
  ambulance: {
    label: 'Ambulance Tracking',
    shortLabel: 'Ambulance',
    helperText: '24×7 emergency ambulance dispatch & transport',
    queryTerm: 'ambulance service 24 hours emergency',
    pinBg: '#E11D48',
    pinBorder: '#9F1239',
    glyphText: 'A',
    imageSrc: '/src/assets/images/ambulance_emergency_unit_1796310603852.jpg',
    imageAlt: 'Emergency medical ambulance vehicle outside hospital entrance',
  },
  oxygen: {
    label: 'Oxygen Cylinder Centres',
    shortLabel: 'Oxygen',
    helperText: 'Medical oxygen cylinder refill & supply depots',
    queryTerm: 'medical oxygen cylinder supplier gas refill',
    pinBg: '#0D9488',
    pinBorder: '#115E59',
    glyphText: 'O₂',
    imageSrc: '/src/assets/images/oxygen_cylinder_medical_1796310603409.jpg',
    imageAlt: 'Green medical oxygen cylinders with pressure regulators and gauges',
  },
  quarantine: {
    label: 'Quarantine Centres',
    shortLabel: 'Quarantine',
    helperText: 'Nearby isolation wards & pandemic quarantine facilities',
    queryTerm: 'quarantine centre isolation hospital covid care center',
    pinBg: '#B45309',
    pinBorder: '#78350F',
    glyphText: 'Q',
    imageSrc: '/src/assets/images/quarantine_hospital_ward_1796310603848.jpg',
    imageAlt: 'Clean hospital quarantine room with HEPA air purifier and bed',
  },
};

function computeHaversineKm(a: LatLngPoint, b: LatLngPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Number((2 * R * Math.asin(Math.sqrt(h))).toFixed(2));
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('429')
  );
}

const CategoryFallbackIcon: React.FC<{ category: SafetyCategory }> = ({ category }) => {
  if (category === 'ambulance') return <Ambulance className="w-6 h-6 text-rose-700" />;
  if (category === 'oxygen') return <Wind className="w-6 h-6 text-teal-700" />;
  if (category === 'quarantine') return <ShieldAlert className="w-6 h-6 text-amber-700" />;
  return <Building2 className="w-6 h-6 text-rose-700" />;
};

interface PlaceMarkerProps {
  place: SafetyPlaceItem;
  isSelected: boolean;
  onSelect: (place: SafetyPlaceItem) => void;
  onClose: () => void;
  onRouteRequest: (place: SafetyPlaceItem) => void;
}

const SafetyPlaceMarker: React.FC<PlaceMarkerProps> = ({
  place,
  isSelected,
  onSelect,
  onClose,
  onRouteRequest,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const meta = CATEGORY_META[place.category];

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={place.location}
        title={place.name}
        onClick={() => onSelect(place)}
      >
        <Pin
          background={isSelected ? '#0F172A' : meta.pinBg}
          borderColor={isSelected ? '#0F172A' : meta.pinBorder}
          glyphColor="#FFFFFF"
          glyphText={meta.glyphText}
          scale={isSelected ? 1.2 : 1.0}
        />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={onClose}>
          <div className="p-1 text-slate-900 space-y-1.5">
            <div className="text-[11px] font-mono text-rose-700 font-semibold">
              {meta.shortLabel}
              {place.distanceKm !== undefined ? ` · ${place.distanceKm} km away` : ''}
            </div>
            <div className="text-sm font-semibold leading-snug">{place.name}</div>
            {place.address && (
              <div className="text-xs text-slate-600 leading-relaxed">{place.address}</div>
            )}
            <div className="pt-1 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onRouteRequest(place)}
                className="text-xs font-semibold text-rose-700 hover:text-rose-900 underline"
              >
                Route from origin
              </button>
              {place.googleMapsURI && (
                <a
                  href={place.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
                >
                  Google Maps
                </a>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface LocatorInnerProps {
  category: SafetyCategory;
  areaQuery: string;
  searchOrigin: LatLngPoint;
  searchTrigger: number;
  selectedPlace: SafetyPlaceItem | null;
  onResultsLoaded: (places: SafetyPlaceItem[], centerUsed: LatLngPoint) => void;
  onSelectPlace: (place: SafetyPlaceItem | null) => void;
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (error: string | null) => void;
  routeTarget: SafetyPlaceItem | null;
  onRouteComputed: (summary: RouteSummary | null) => void;
  onRequestRoute: (place: SafetyPlaceItem) => void;
}

const LocatorMapInner: React.FC<LocatorInnerProps> = ({
  category,
  areaQuery,
  searchOrigin,
  searchTrigger,
  selectedPlace,
  onResultsLoaded,
  onSelectPlace,
  onLoadingChange,
  onErrorChange,
  routeTarget,
  onRouteComputed,
  onRequestRoute,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const routesLib = useMapsLibrary('routes');
  const coreLib = useMapsLibrary('core');

  const [places, setPlaces] = useState<SafetyPlaceItem[]>([]);
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  const clearPolylines = useCallback(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
  }, []);

  useEffect(() => {
    if (!placesLib || !map) return;

    let cancelled = false;
    const runSearch = async () => {
      onLoadingChange(true);
      onErrorChange(null);
      clearPolylines();
      onRouteComputed(null);

      const meta = CATEGORY_META[category];
      const trimmedArea = areaQuery.trim();
      const textQuery = trimmedArea
        ? `${meta.queryTerm} in ${trimmedArea}`
        : meta.queryTerm;

      try {
        const request: google.maps.places.SearchByTextRequest & {
          internalUsageAttributionIds?: string[];
        } = {
          textQuery,
          fields: [
            'id',
            'displayName',
            'location',
            'formattedAddress',
            'businessStatus',
            'googleMapsURI',
          ],
          maxResultCount: 10,
          language: 'en',
          region: 'IN',
          internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
        };

        if (!trimmedArea) {
          request.locationBias = {
            center: searchOrigin,
            radius: 15000,
          };
        }

        const { places: found } = await placesLib.Place.searchByText(request);
        if (cancelled) return;

        const validList: SafetyPlaceItem[] = (found ?? [])
          .filter((p: google.maps.places.Place) => p.location != null)
          .map((p: google.maps.places.Place, index: number) => {
            const locObj = p.location!;
            const lat =
              typeof locObj.lat === 'function'
                ? locObj.lat()
                : (locObj as unknown as LatLngPoint).lat;
            const lng =
              typeof locObj.lng === 'function'
                ? locObj.lng()
                : (locObj as unknown as LatLngPoint).lng;
            const coords: LatLngPoint = { lat, lng };
            return {
              id: p.id || `${category}-${index}`,
              name: p.displayName || 'Medical Facility',
              address: p.formattedAddress || '',
              location: coords,
              businessStatus: p.businessStatus || undefined,
              googleMapsURI: p.googleMapsURI || undefined,
              category,
              distanceKm: computeHaversineKm(searchOrigin, coords),
            };
          });

        setPlaces(validList);

        const firstLoc = validList[0]?.location ?? searchOrigin;
        if (validList.length > 0 && coreLib?.LatLngBounds) {
          const bounds = new coreLib.LatLngBounds();
          if (!trimmedArea) {
            bounds.extend(searchOrigin);
          }
          validList.forEach((item) => bounds.extend(item.location));
          map.fitBounds(bounds, 56);
        } else {
          map.panTo(searchOrigin);
        }

        onResultsLoaded(validList, trimmedArea ? firstLoc : searchOrigin);
      } catch (err) {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onErrorChange(
          'Unable to load nearby facility locations right now. Try adjusting the search area.'
        );
        setPlaces([]);
        onResultsLoaded([], searchOrigin);
      } finally {
        if (!cancelled) {
          onLoadingChange(false);
        }
      }
    };

    void runSearch();
    return () => {
      cancelled = true;
    };
  }, [
    placesLib,
    coreLib,
    map,
    category,
    areaQuery,
    searchOrigin,
    searchTrigger,
    clearPolylines,
    onErrorChange,
    onLoadingChange,
    onResultsLoaded,
    onRouteComputed,
  ]);

  useEffect(() => {
    clearPolylines();
    if (!routesLib || !map || !routeTarget) {
      onRouteComputed(null);
      return;
    }

    let cancelled = false;
    const computeSafetyRoute = async () => {
      try {
        const request = {
          origin: searchOrigin,
          destination: routeTarget.location,
          travelMode: 'DRIVING',
          fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
        };

        const routeCls = routesLib.Route as unknown as {
          computeRoutes: (req: typeof request) => Promise<{
            routes?: Array<{
              createPolylines: () => google.maps.Polyline[];
              viewport?: google.maps.LatLngBounds;
              distanceMeters?: number;
              durationMillis?: number;
            }>;
          }>;
        };

        const response = await routeCls.computeRoutes(request);
        if (cancelled) return;

        const primaryRoute = response?.routes?.[0];
        if (!primaryRoute) {
          onRouteComputed(null);
          return;
        }

        const lines = primaryRoute.createPolylines();
        lines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#BE123C',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = lines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 60);
        }

        onRouteComputed({
          distanceKm: Number(((primaryRoute.distanceMeters ?? 0) / 1000).toFixed(2)),
          durationMins: Math.max(1, Math.round((primaryRoute.durationMillis ?? 0) / 60000)),
          destinationName: routeTarget.name,
        });
      } catch (err) {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteComputed(null);
      }
    };

    void computeSafetyRoute();
    return () => {
      cancelled = true;
      clearPolylines();
    };
  }, [routesLib, map, routeTarget, searchOrigin, clearPolylines, onRouteComputed]);

  return (
    <Map
      defaultCenter={DEFAULT_CENTER}
      defaultZoom={12}
      mapId="DEMO_MAP_ID"
      gestureHandling="greedy"
      mapTypeControl={false}
      streetViewControl={false}
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      className="w-full h-full"
    >
      <AdvancedMarker position={searchOrigin} title="Current Search Origin">
        <div className="w-4 h-4 rounded-full bg-slate-900 border-2 border-white shadow-md" />
      </AdvancedMarker>

      {places.map((place) => (
        <SafetyPlaceMarker
          key={place.id}
          place={place}
          isSelected={selectedPlace?.id === place.id}
          onSelect={(p) => {
            onSelectPlace(p);
            map?.panTo(p.location);
          }}
          onClose={() => onSelectPlace(null)}
          onRouteRequest={onRequestRoute}
        />
      ))}
    </Map>
  );
};

export const EmergencyNearbyLocator: React.FC = () => {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

  const [category, setCategory] = useState<SafetyCategory>('ambulance');
  const [sortOrder, setSortOrder] = useState<SortOrder>('distance');
  const [areaInput, setAreaInput] = useState<string>('');
  const [committedArea, setCommittedArea] = useState<string>('');
  const [searchOrigin, setSearchOrigin] = useState<LatLngPoint>(DEFAULT_CENTER);
  const [searchTrigger, setSearchTrigger] = useState<number>(0);

  const [places, setPlaces] = useState<SafetyPlaceItem[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<SafetyPlaceItem | null>(null);
  const [routeTarget, setRouteTarget] = useState<SafetyPlaceItem | null>(null);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const [loading, setLoading] = useState<boolean>(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sortedPlaces = useMemo(() => {
    const copy = [...places];
    if (sortOrder === 'name') {
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    }
    return copy.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  }, [places, sortOrder]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedPlace(null);
    setRouteTarget(null);
    setCommittedArea(areaInput);
    setSearchTrigger((n) => n + 1);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Browser geolocation is unavailable in this environment.');
      return;
    }
    setGpsStatus('Requesting device location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setSearchOrigin(coords);
        setAreaInput('');
        setCommittedArea('');
        setSelectedPlace(null);
        setRouteTarget(null);
        setGpsStatus(`Origin updated (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`);
        setSearchTrigger((n) => n + 1);
      },
      () => {
        setGpsStatus('Location permission declined. Enter a city or neighborhood instead.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleCategorySwitch = (next: SafetyCategory) => {
    setCategory(next);
    setSelectedPlace(null);
    setRouteTarget(null);
    setRouteSummary(null);
  };

  const handleResultsLoaded = useCallback((loaded: SafetyPlaceItem[]) => {
    setPlaces(loaded);
  }, []);

  return (
    <section id="nearby-safety" className="scroll-mt-24 py-12 border-t border-rose-200/70">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-mono text-rose-700 tracking-wide mb-1.5">
            03 · Safety & Emergency Resource Locator
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Track Nearby Hospitals, Ambulances, Oxygen Cylinders & Quarantine Centres
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mt-2">
            Select a service card below to locate nearby hospitals, emergency ambulances, medical oxygen cylinder suppliers, or quarantine isolation centres with live driving routes.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white rounded-lg border border-rose-200 shrink-0 self-start">
          <button
            type="button"
            onClick={() => setSortOrder('distance')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              sortOrder === 'distance'
                ? 'bg-rose-700 text-white'
                : 'text-slate-700 hover:bg-rose-50'
            }`}
          >
            Sort: Nearest
          </button>
          <button
            type="button"
            onClick={() => setSortOrder('name')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              sortOrder === 'name'
                ? 'bg-rose-700 text-white'
                : 'text-slate-700 hover:bg-rose-50'
            }`}
          >
            Sort: Name A–Z
          </button>
        </div>
      </div>

      {/* Visual Category Selector Cards with Ambulance, Oxygen Cylinder & Quarantine Photos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {(Object.keys(CATEGORY_META) as SafetyCategory[]).map((cat) => {
          const meta = CATEGORY_META[cat];
          const isActive = category === cat;
          const imgBroken = failedImages[cat];
          return (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategorySwitch(cat)}
              className={`group text-left bg-white rounded-xl border overflow-hidden transition-all ${
                isActive
                  ? 'border-rose-600 ring-2 ring-rose-600/20'
                  : 'border-rose-200/80 hover:border-rose-400'
              }`}
            >
              <div className="aspect-[4/3] w-full bg-rose-50 relative overflow-hidden">
                {meta.imageSrc && !imgBroken ? (
                  <img
                    src={meta.imageSrc}
                    alt={meta.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [cat]: true }))
                    }
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-rose-50 to-slate-100">
                    <CategoryFallbackIcon category={cat} />
                    <span className="text-xs font-medium text-slate-700">
                      {meta.shortLabel}
                    </span>
                  </div>
                )}
              </div>
              <div className="p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {meta.label}
                  </span>
                  <span
                    className={`text-[11px] font-mono font-semibold shrink-0 ${
                      isActive ? 'text-rose-700' : 'text-slate-400'
                    }`}
                  >
                    {isActive ? '● Active' : 'Select'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-snug">
                  {meta.helperText}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Location Search & GPS Bar */}
      <div className="bg-white border border-rose-200/80 rounded-xl p-4 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={areaInput}
              onChange={(e) => setAreaInput(e.target.value)}
              placeholder="Enter city, area, or pincode (e.g. Pune, Mumbai, Nashik)"
              aria-label="Search city or area for nearby medical facilities"
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-600"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Search Area
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleUseGps}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-800 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>Use My GPS Location</span>
          </button>
          {gpsStatus && (
            <span className="text-xs font-mono text-slate-600">{gpsStatus}</span>
          )}
        </div>
      </div>

      {!apiKey ? (
        <div className="bg-white border border-rose-200 rounded-xl p-8 text-center text-sm text-slate-600">
          Google Maps API key is not configured yet. Please enable Google Maps setup to load nearby hospitals, ambulances, oxygen cylinder centres, and quarantine locations.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Interactive Google Map */}
          <div className="lg:col-span-7 bg-white border border-rose-200/80 rounded-xl overflow-hidden flex flex-col">
            <div className="px-5 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-900">
                Live Map · {CATEGORY_META[category].label}
              </span>
              {routeSummary ? (
                <span className="font-mono tabular-nums font-semibold text-rose-700">
                  Route to {routeSummary.destinationName}: {routeSummary.distanceKm} km · ~
                  {routeSummary.durationMins} min drive
                </span>
              ) : (
                <span className="text-slate-500">
                  Click any pin to inspect address or compute safety route
                </span>
              )}
            </div>

            <div className="w-full h-[440px]">
              <APIProvider
                apiKey={apiKey}
                language="en"
                region="IN"
                libraries={['places', 'routes', 'marker', 'geometry']}
              >
                <LocatorMapInner
                  category={category}
                  areaQuery={committedArea}
                  searchOrigin={searchOrigin}
                  searchTrigger={searchTrigger}
                  selectedPlace={selectedPlace}
                  onResultsLoaded={handleResultsLoaded}
                  onSelectPlace={setSelectedPlace}
                  onLoadingChange={setLoading}
                  onErrorChange={setErrorMsg}
                  routeTarget={routeTarget}
                  onRouteComputed={setRouteSummary}
                  onRequestRoute={(p) => {
                    setSelectedPlace(p);
                    setRouteTarget(p);
                  }}
                />
              </APIProvider>
            </div>
          </div>

          {/* Results List Panel */}
          <div className="lg:col-span-5 bg-white border border-rose-200/80 rounded-xl p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {CATEGORY_META[category].label} Found
                  </h3>
                  <p className="text-xs text-slate-500">
                    {committedArea ? `Area: ${committedArea}` : 'Near active origin coordinates'}
                    {' · '}
                    {sortOrder === 'distance' ? 'Sorted nearest first' : 'Sorted A–Z'}
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs font-semibold text-rose-700">
                  {loading ? 'Searching...' : `${sortedPlaces.length} results`}
                </span>
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 mb-3">
                  {errorMsg}
                </div>
              )}

              {!loading && sortedPlaces.length === 0 && !errorMsg ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No matching locations found in this radius. Try entering a larger city name above.
                </div>
              ) : (
                <ul className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                  {sortedPlaces.map((place) => {
                    const isSelected = selectedPlace?.id === place.id;
                    return (
                      <li
                        key={place.id}
                        className={`p-3 rounded-lg border transition-colors ${
                          isSelected
                            ? 'bg-rose-50 border-rose-400'
                            : 'bg-slate-50 border-slate-200 hover:bg-rose-50/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedPlace(place)}
                            className="text-left flex-1 min-w-0"
                          >
                            <div className="text-xs font-semibold text-slate-900 truncate">
                              {place.name}
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                              {place.address || 'Address available on Google Maps'}
                            </div>
                          </button>

                          {!committedArea && place.distanceKm !== undefined && (
                            <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-700 shrink-0">
                              {place.distanceKm} km
                            </span>
                          )}
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPlace(place);
                              setRouteTarget(place);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 hover:text-rose-900 whitespace-nowrap"
                          >
                            <Navigation className="w-3 h-3" />
                            <span>Show Safety Route</span>
                          </button>

                          {place.googleMapsURI && (
                            <a
                              href={place.googleMapsURI}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-medium text-slate-600 hover:text-slate-900 underline whitespace-nowrap"
                            >
                              Open in Maps
                            </a>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
              Safety notice: Use this locator for pandemic preparedness and facility discovery. For acute medical emergencies, dial 112 or 108 immediately.
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
