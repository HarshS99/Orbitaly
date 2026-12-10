export interface BirthLocation {
  name: string;
  stateOrCountry: string;
  latitude: number;
  longitude: number;
  timezoneName: string;
  timezoneOffsetMinutes: number;
}

export const BIRTH_LOCATIONS: BirthLocation[] = [
  { name: "New Delhi", stateOrCountry: "Delhi, India", latitude: 28.6139, longitude: 77.209, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Mumbai", stateOrCountry: "Maharashtra, India", latitude: 19.076, longitude: 72.8777, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Bengaluru", stateOrCountry: "Karnataka, India", latitude: 12.9716, longitude: 77.5946, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Hyderabad", stateOrCountry: "Telangana, India", latitude: 17.385, longitude: 78.4867, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Chennai", stateOrCountry: "Tamil Nadu, India", latitude: 13.0827, longitude: 80.2707, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Kolkata", stateOrCountry: "West Bengal, India", latitude: 22.5726, longitude: 88.3639, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Pune", stateOrCountry: "Maharashtra, India", latitude: 18.5204, longitude: 73.8567, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Ahmedabad", stateOrCountry: "Gujarat, India", latitude: 23.0225, longitude: 72.5714, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Jaipur", stateOrCountry: "Rajasthan, India", latitude: 26.9124, longitude: 75.7873, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Lucknow", stateOrCountry: "Uttar Pradesh, India", latitude: 26.8467, longitude: 80.9462, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Varanasi", stateOrCountry: "Uttar Pradesh, India", latitude: 25.3176, longitude: 82.9739, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Patna", stateOrCountry: "Bihar, India", latitude: 25.5941, longitude: 85.1376, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Chandigarh", stateOrCountry: "Chandigarh, India", latitude: 30.7333, longitude: 76.7794, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Bhopal", stateOrCountry: "Madhya Pradesh, India", latitude: 23.2599, longitude: 77.4126, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Kochi", stateOrCountry: "Kerala, India", latitude: 9.9312, longitude: 76.2673, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "Guwahati", stateOrCountry: "Assam, India", latitude: 26.1445, longitude: 91.7362, timezoneName: "Asia/Kolkata", timezoneOffsetMinutes: 330 },
  { name: "London", stateOrCountry: "United Kingdom", latitude: 51.5072, longitude: -0.1276, timezoneName: "Europe/London", timezoneOffsetMinutes: 0 },
  { name: "New York", stateOrCountry: "United States", latitude: 40.7128, longitude: -74.006, timezoneName: "America/New_York", timezoneOffsetMinutes: -300 },
  { name: "San Francisco", stateOrCountry: "United States", latitude: 37.7749, longitude: -122.4194, timezoneName: "America/Los_Angeles", timezoneOffsetMinutes: -480 },
  { name: "Dubai", stateOrCountry: "UAE", latitude: 25.2048, longitude: 55.2708, timezoneName: "Asia/Dubai", timezoneOffsetMinutes: 240 },
  { name: "Singapore", stateOrCountry: "Singapore", latitude: 1.3521, longitude: 103.8198, timezoneName: "Asia/Singapore", timezoneOffsetMinutes: 480 },
  { name: "Tokyo", stateOrCountry: "Japan", latitude: 35.6762, longitude: 139.6503, timezoneName: "Asia/Tokyo", timezoneOffsetMinutes: 540 },
  { name: "Sydney", stateOrCountry: "Australia", latitude: -33.8688, longitude: 151.2093, timezoneName: "Australia/Sydney", timezoneOffsetMinutes: 600 },
  { name: "Toronto", stateOrCountry: "Canada", latitude: 43.6532, longitude: -79.3832, timezoneName: "America/Toronto", timezoneOffsetMinutes: -300 },
];

export function searchBirthLocations(query: string): BirthLocation[] {
  const q = query.trim().toLowerCase();
  if (!q) return BIRTH_LOCATIONS.slice(0, 12);
  return BIRTH_LOCATIONS.filter(
    (loc) =>
      loc.name.toLowerCase().includes(q) ||
      loc.stateOrCountry.toLowerCase().includes(q)
  ).slice(0, 12);
}
