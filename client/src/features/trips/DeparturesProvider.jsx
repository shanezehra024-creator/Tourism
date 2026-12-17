import { useMemo } from "react";
import { useAsync } from "../../hooks/useAsync";
import { asList } from "../../utils/format";
import { getDepartures, getTrips } from "./tripsApi";
import { DeparturesContext } from "./departuresContext";

// Summit Night: loads the upcoming departures and trips once for the whole public site (read-only).
export function DeparturesProvider({ children }) {
  const deps = useAsync(() => getDepartures(), []);
  const trips = useAsync(() => getTrips({}), []);
  const value = useMemo(
    () => ({ departures: asList(deps.data), trips: asList(trips.data), loading: deps.loading || trips.loading }),
    [deps.data, trips.data, deps.loading, trips.loading]
  );
  return <DeparturesContext.Provider value={value}>{children}</DeparturesContext.Provider>;
}
