// Browser GPS helpers (works on https:// or http://localhost only)
export const getPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("This browser can't share location"));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) }),
      (e) => reject(new Error(e.code === 1 ? "Location permission denied — allow it in the browser address bar" : "Couldn't get your location, try again")),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
    );
  });

export const distanceMeters = (a, b) => {
  const R = 6371000, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
};

export const nearestOffice = (pos, offices = []) => {
  if (!pos || !offices.length) return null;
  return offices
    .map((o) => ({ ...o, distance: distanceMeters(pos, { lat: o.Latitude, lng: o.Longitude }) }))
    .sort((a, b) => a.distance - b.distance)[0];
};

export const mapLink = (lat, lng) => `https://www.google.com/maps?q=${lat},${lng}`;
