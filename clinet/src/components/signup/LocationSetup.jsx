import { useState } from 'react';
import {
  CheckCircleIcon,
  CompassIcon,
  MapPinIcon,
  SpinnerIcon,
} from './AuthIcons';
import { QUICK_CITIES } from '../../utils/signupValidation';

function LocationSetup({ data, onChange }) {
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');
  const [geoStatus, setGeoStatus] = useState('idle'); // 'idle' | 'granted' | 'denied'

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('denied');
      setGeoMessage('Location services are not supported in this browser. Please enter your city manually.');
      return;
    }

    setLocating(true);
    setGeoMessage('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        setGeoStatus('granted');
        onChange('locationGranted', true);
        onChange('coords', {
          lat: Number(position.coords.latitude.toFixed(4)),
          lng: Number(position.coords.longitude.toFixed(4)),
        });
        setGeoMessage('Location permission granted! Enter or confirm your city below.');
      },
      (err) => {
        setLocating(false);
        setGeoStatus('denied');
        onChange('locationGranted', false);
        setGeoMessage(
          err.code === 1
            ? 'Location access was declined. No worries — just type your city below.'
            : 'Unable to detect location right now. Please select or type your city.'
        );
      },
      { timeout: 8000 }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#29202B]">
          Where are you based?
        </h2>
        <p className="text-sm text-[#706472] mt-1">
          Discover genuine people nearby and control how far you&apos;d like to search.
        </p>
      </div>

      {/* City Input */}
      <div>
        <label
          htmlFor="onboard-city"
          className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80 mb-1.5"
        >
          City
        </label>
        <div className="relative group">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#706472] group-focus-within:text-[#D96B88] transition-colors">
            <MapPinIcon className="w-4 h-4" />
          </span>
          <input
            id="onboard-city"
            type="text"
            value={data.city}
            onChange={(e) => onChange('city', e.target.value)}
            placeholder="e.g. Mumbai"
            autoComplete="address-level2"
            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-[#F3E8EF] bg-[#FFFFFF] text-sm text-[#29202B] placeholder:text-[#706472]/70 focus:outline-none focus:bg-white focus:border-[#D96B88] focus:ring-4 focus:ring-[#D96B88]/15 transition-all"
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_CITIES.map((city) => {
            const active = data.city.toLowerCase() === city.toLowerCase();
            return (
              <button
                key={city}
                type="button"
                onClick={() => onChange('city', city)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#D96B88] text-white border-transparent'
                    : 'bg-white text-[#29202B]/80 border-[#F3E8EF] hover:border-[#D96B88]/45 hover:bg-[#FFF9F6]/50'
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>
      </div>

      {/* Location Permission Card */}
      <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-[#FFF9F6]/65 via-white to-[#F3E8EF]/65 border border-[#F3E8EF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-2xl bg-white border border-[#F3E8EF] text-[#29202B] flex items-center justify-center shrink-0 shadow-xs">
            {geoStatus === 'granted' || data.locationGranted ? (
              <CheckCircleIcon className="w-5 h-5 text-emerald-500" />
            ) : (
              <CompassIcon className="w-5 h-5" />
            )}
          </span>
          <div>
            <p className="text-sm font-bold text-[#29202B]">
              Enable location permission
            </p>
            <p className="text-xs text-[#706472] mt-0.5 leading-relaxed">
              Optional. Helps refine nearby matches while keeping your exact address private.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRequestLocation}
          disabled={locating}
          className="shrink-0 px-4 py-2.5 rounded-2xl bg-white border border-[#29202B]/35 text-[#29202B] text-xs font-bold hover:bg-[#29202B] hover:text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          {locating ? (
            <>
              <SpinnerIcon className="w-3.5 h-3.5" />
              Locating...
            </>
          ) : geoStatus === 'granted' || data.locationGranted ? (
            'Permission Granted'
          ) : (
            'Allow Location'
          )}
        </button>
      </div>

      {geoMessage && (
        <p
          className={`text-xs font-medium px-3.5 py-2.5 rounded-2xl border ${
            geoStatus === 'granted'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          {geoMessage}
        </p>
      )}

      {/* Discovery Distance */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white border border-[#F3E8EF] shadow-[0_8px_24px_-16px_rgba(41,32,43,0.12)]">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#29202B]/80">
              Discovery distance
            </p>
            <p className="text-xs text-[#706472] mt-0.5">
              Show profiles within this radius around you
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#F3E8EF] text-[#29202B] text-sm font-bold tabular-nums">
            {data.distance} km
          </span>
        </div>

        <input
          type="range"
          min={5}
          max={250}
          step={5}
          value={data.distance}
          onChange={(e) => onChange('distance', Number(e.target.value))}
          className="w-full accent-[#D96B88] cursor-pointer"
        />
        <div className="flex justify-between text-[10.5px] text-[#706472] mt-1.5">
          <span>5 km (Local)</span>
          <span>100 km</span>
          <span>250 km (Regional)</span>
        </div>
      </div>
    </div>
  );
}

export default LocationSetup;
