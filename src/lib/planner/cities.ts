/** Big departure cities with coordinates, so "use my location" needs no map service. */
const cities: readonly (readonly [string, number, number])[] = [
  ["Mumbai", 19.076, 72.8777], ["Delhi", 28.6139, 77.209], ["Bengaluru", 12.9716, 77.5946],
  ["Hyderabad", 17.385, 78.4867], ["Chennai", 13.0827, 80.2707], ["Kolkata", 22.5726, 88.3639],
  ["Ahmedabad", 23.0225, 72.5714], ["Pune", 18.5204, 73.8567], ["Vadodara", 22.3072, 73.1812],
  ["Surat", 21.1702, 72.8311], ["Rajkot", 22.3039, 70.8022], ["Jaipur", 26.9124, 75.7873],
  ["Lucknow", 26.8467, 80.9462], ["Kanpur", 26.4499, 80.3319], ["Varanasi", 25.3176, 82.9739],
  ["Patna", 25.5941, 85.1376], ["Ranchi", 23.3441, 85.3096], ["Bhopal", 23.2599, 77.4126],
  ["Indore", 22.7196, 75.8577], ["Nagpur", 21.1458, 79.0882], ["Nashik", 19.9975, 73.7898],
  ["Raipur", 21.2514, 81.6296], ["Bhubaneswar", 20.2961, 85.8245], ["Visakhapatnam", 17.6868, 83.2185],
  ["Vijayawada", 16.5062, 80.648], ["Coimbatore", 11.0168, 76.9558], ["Madurai", 9.9252, 78.1198],
  ["Kochi", 9.9312, 76.2673], ["Thiruvananthapuram", 8.5241, 76.9366], ["Mangaluru", 12.9141, 74.856],
  ["Mysuru", 12.2958, 76.6394], ["Panaji", 15.4909, 73.8278], ["Chandigarh", 30.7333, 76.7794],
  ["Amritsar", 31.634, 74.8723], ["Ludhiana", 30.901, 75.8573], ["Dehradun", 30.3165, 78.0322],
  ["Jammu", 32.7266, 74.857], ["Srinagar", 34.0837, 74.7973], ["Guwahati", 26.1445, 91.7362],
  ["Jodhpur", 26.2389, 73.0243], ["Udaipur", 24.5854, 73.7125],
];

/** The big city closest to a position; a town outside the list gets its nearest hub. */
export function nearestCity(latitude: number, longitude: number): string {
  const rad = Math.PI / 180;
  let best = "";
  let least = Infinity;
  for (const [name, lat, lng] of cities) {
    const x = (lng - longitude) * rad * Math.cos(((lat + latitude) / 2) * rad);
    const y = (lat - latitude) * rad;
    const distance = x * x + y * y;
    if (distance < least) {
      least = distance;
      best = name;
    }
  }
  return best;
}

/** Every city a traveller can pick as home, A to Z. */
export const cityNames: readonly string[] = cities.map(([name]) => name).toSorted();
