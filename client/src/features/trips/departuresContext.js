import { createContext, useContext, useMemo } from "react";

// Summit Night: one shared, read-only copy of the upcoming departures (GET /api/departures) and trips,
// so the seat alerts (ticker, trip cards, "Leaving soon") all show the same live seat numbers.
// Nothing here changes seats: the server stays the only place that does.
export const LOW_SEATS = 6; // "Hurry up" shows at this many seats left or fewer

export const DeparturesContext = createContext({ departures: [], trips: [], loading: true });

export const isOpen = (d) => d && d.status !== "full" && d.status !== "closed" && d.seatsLeft > 0;

// The next open departure of one trip, or null.
export function useNextDeparture(tripId) {
  const { departures } = useContext(DeparturesContext);
  return useMemo(
    () => departures.filter((d) => String(d.tripId) === String(tripId) && isOpen(d))
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate))[0] || null,
    [departures, tripId]
  );
}

// Open departures joined with their trip, soonest first.
export function useUpcoming() {
  const { departures, trips, loading } = useContext(DeparturesContext);
  const list = useMemo(() => {
    const byId = new Map(trips.map((t) => [String(t._id), t]));
    return departures
      .filter(isOpen)
      .map((d) => ({ ...d, trip: byId.get(String(d.tripId)) }))
      .filter((d) => d.trip)
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  }, [departures, trips]);
  return { list, loading };
}
