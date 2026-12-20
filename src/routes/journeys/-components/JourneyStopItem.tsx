import type { FC } from "react";
import type { JourneyEvent } from "@/api/rest/model";
import { cn } from "@/lib/utils.ts";
import { JourneyEventTime } from "@/routes/journeys/-components/JourneyEventTime.tsx";
import { JourneyStopPlatform } from "@/routes/journeys/-components/JourneyStopPlatform.tsx";
import { JourneyStopTypeIndicator } from "@/routes/journeys/-components/JourneyStopTypeIndicator.tsx";
import { JourneyTimelineMarker } from "@/routes/journeys/-components/JourneyTimelineMarker.tsx";

type StopItemProps = {
  arrival?: JourneyEvent;
  departure?: JourneyEvent;
  timeFormatter: (isoTime: string) => string;
};

const isDepartureConfirmed = (arrival?: JourneyEvent, departure?: JourneyEvent) => {
  if (departure) {
    // if there is a departure event, base this info on it exclusively
    return departure.realtimeTimeType === "REAL";
  }

  if (arrival) {
    // if there is only an arrival event for the point (last station of a journey), then use that info instead
    return arrival.realtimeTimeType === "REAL";
  }

  return false;
};

export const JourneyStopItem: FC<StopItemProps> = ({ arrival, departure, timeFormatter }) => {
  const departureConfirmed = isDepartureConfirmed(arrival, departure);
  const point = arrival?.point ?? departure?.point;
  return (
    <div className="flex items-center space-x-3">
      <JourneyTimelineMarker arrival={arrival} departure={departure} />

      <div className={"flex flex-col"}>
        {arrival !== undefined && <JourneyEventTime event={arrival} timeFormatter={timeFormatter} />}
        {departure !== undefined && <JourneyEventTime event={departure} timeFormatter={timeFormatter} />}
      </div>

      <div className={"flex items-center space-x-1.5 basis-0 grow"}>
        <span
          className={cn("font-medium text-balance", (arrival?.additional || departure?.additional) && "text-green-600")}
        >
          {point?.name}
        </span>
        <JourneyStopTypeIndicator stopType={arrival?.stopType ?? departure?.stopType ?? "NONE"} />
      </div>

      <div className={"flex flex-col justify-end ml-auto"}>
        {arrival !== undefined && <JourneyStopPlatform event={arrival} departureConfirmed={departureConfirmed} />}
        {departure !== undefined && <JourneyStopPlatform event={departure} departureConfirmed={departureConfirmed} />}
      </div>
    </div>
  );
};
