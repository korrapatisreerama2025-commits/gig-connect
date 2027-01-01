export interface DetectedLocation {
  lat: number;
  lon: number;
  area: string;
  city: string;
  displayLabel: string;
  matchedSeedLocality: string | null;
}

const SEED_LOCALITIES = [
  'Madhapur',
  'Gachibowli',
  'Kukatpally',
  'Secunderabad',
  'LB Nagar',
  'Banjara Hills',
];

function matchSeedLocality(text: string): string | null {
  const lower = text.toLowerCase();
  for (const loc of SEED_LOCALITIES) {
    if (lower.includes(loc.toLowerCase())) return loc;
  }
  return null;
}

export async function reverseGeocode(lat: number, lon: number): Promise<DetectedLocation> {
  const fallback: DetectedLocation = {
    lat,
    lon,
    area: `${lat.toFixed(3)}, ${lon.toFixed(3)}`,
    city: 'Your Area',
    displayLabel: `${lat.toFixed(3)}, ${lon.toFixed(3)}`,
    matchedSeedLocality: null,
  };

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=14&addressdetails=1`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return fallback;
    const data = await res.json();
    const addr = data?.address || {};
    const area =
      addr.suburb ||
      addr.neighbourhood ||
      addr.quarter ||
      addr.village ||
      addr.town ||
      addr.city_district ||
      addr.county ||
      addr.city ||
      fallback.area;
    const city = addr.city || addr.town || addr.state_district || addr.state || '';
    const displayLabel = city && city !== area ? `${area}, ${city}` : area;
    const fullText = `${area} ${city} ${data?.display_name || ''}`;
    return {
      lat,
      lon,
      area,
      city: city || 'Your Area',
      displayLabel,
      matchedSeedLocality: matchSeedLocality(fullText),
    };
  } catch {
    return fallback;
  }
}

export function detectBrowserLocation(): Promise<DetectedLocation> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const loc = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
        resolve(loc);
      },
      (err) => {
        reject(
          new Error(
            err.code === err.PERMISSION_DENIED
              ? 'Location permission denied. Please allow location access or choose a locality manually.'
              : 'Unable to detect your location right now.'
          )
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}
