import { useQuery } from "@tanstack/react-query";
import type { FeatureCollection } from "geojson";
import { type FC, memo } from "react";
import { Layer, Source } from "react-map-gl/maplibre";
import { getGetJourneyRouteQueryOptions } from "@/api/rest/endpoints.ts";

export const JourneyPolyline: FC<{ journeyId: string }> = memo(({ journeyId }) => {
  const { data: route } = useQuery(
    getGetJourneyRouteQueryOptions(journeyId, {
      includeCancelled: true,
      includeAdditional: true,
      allowFallback: true,
    }),
  );

  if (!route) {
    return null;
  }

  const geoJson = route as unknown as FeatureCollection;
  return (
    <Source key={`jpls-${journeyId}`} id={`jpls-${journeyId}`} type={"geojson"} data={geoJson}>
      <Layer
        id={`jpll-${journeyId}`}
        type="line"
        filter={["==", ["geometry-type"], "LineString"]}
        paint={{
          "line-width": 3,
          "line-color": "#2563eb",
        }}
      />
    </Source>
  );
});
