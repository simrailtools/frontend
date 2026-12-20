import type { FC, PropsWithChildren } from "react";
import type { Journey, JourneyEvent, VehicleSequence } from "@/api/rest/model";
import { Heading } from "@/components/Heading.tsx";

type JourneyBaseInfoProps = {
  journey: Journey;
  composition: VehicleSequence | undefined;
  timeFormatter: (isoTime: string) => string;
};

const findLastPlayableEvent = (events: JourneyEvent[]) => {
  for (let index = events.length - 1; index >= 0; index--) {
    const event = events[index];
    if (event.point.playable) {
      return event;
    }
  }
};

const InfoText: FC<{ heading: string } & PropsWithChildren> = ({ heading, children }) => (
  <div>
    <Heading level={2}>{heading}</Heading>
    {children}
  </div>
);

const InfoLine: FC<{ display?: string } & PropsWithChildren> = ({ display, children }) => (
  <div className={"flex flex-row space-x-1"}>
    {display !== undefined && <p className={"font-semibold"}>{display}:</p>}
    {children}
  </div>
);

export const JourneyBaseInfo: FC<JourneyBaseInfoProps> = ({ journey, composition, timeFormatter }) => {
  // first and last event of journey
  const firstEvent = journey.events[0];
  const lastEvent = journey.events[journey.events.length - 1];

  // first and last event of journey in playable border
  const firstPlayableEvent = journey.events.find(event => event.point.playable);
  const lastPlayableEvent = findLastPlayableEvent(journey.events);

  // find the maximum speed of the train long the events
  const vMax = Math.max(...journey.events.filter(event => event.maxSpeed > 0).map(event => event.maxSpeed));

  // resolve information about vehicle composition
  const tractionUnit = composition?.vehicles.at(0);
  const compositionWeight = composition?.vehicles
    .map(vehicle => {
      const loadWeight = vehicle.loadWeight ?? 0;
      return vehicle.railcar.weight + loadWeight;
    })
    .reduce((partial, element) => partial + element, 0);
  const compositionLength = composition?.vehicles
    .map(vehicle => vehicle.railcar.length)
    .reduce((partial, element) => partial + element, 0);

  return (
    <div className="grid gap-1 grid-cols-2 pt-4 px-4">
      <InfoText heading={"Train Info"}>
        {/* Train Category, Number, Line, Label */}
        <div className={"flex flex-row space-x-1 text-lg"}>
          <p>
            {journey.transport.category} {journey.transport.number}
          </p>
          {journey.transport.line !== undefined && <p>({journey.transport.line})</p>}
          {journey.transport.label !== undefined && <p>"{journey.transport.label}"</p>}
        </div>

        {/* Journey Max Speed */}
        {vMax > 0 && vMax < Number.MAX_SAFE_INTEGER && (
          <InfoLine display={"Vmax"}>
            <p>{vMax} km/h</p>
          </InfoLine>
        )}

        {/* Traction Unit, Wagon Count, Length/Weight */}
        {tractionUnit !== undefined && (
          <>
            <div className={"flex flex-row space-x-3"}>
              <InfoLine display={"Traction Unit"}>
                <p>
                  {tractionUnit.railcar.displayName}
                  {tractionUnit.railcar.name !== undefined && <> "{tractionUnit.railcar.name}"</>}
                </p>
              </InfoLine>
              <InfoLine display={"Wagon Count"}>
                <p>{composition?.vehicles?.length ?? 0}</p>
              </InfoLine>
            </div>
            <div className={"flex flex-row space-x-3"}>
              <InfoLine display={"Length"}>
                <p>{Math.round(compositionLength ?? 0)}m</p>
              </InfoLine>
              <InfoLine display={"Weight"}>
                <p>{Math.round(compositionWeight ?? 0)}t</p>
              </InfoLine>
            </div>
          </>
        )}
      </InfoText>

      <InfoText heading={"Route"}>
        {/* Full/Playable Journey Route Parts */}
        <InfoLine display={"Full"}>
          <p>
            {firstEvent.point.name} &#8614; {lastEvent.point.name}
          </p>
        </InfoLine>
        {firstPlayableEvent !== undefined && lastPlayableEvent !== undefined && (
          <InfoLine display={"Playable"}>
            <p>
              {firstPlayableEvent.point.name} &#8614; {lastPlayableEvent.point.name}
            </p>
          </InfoLine>
        )}

        {/* Display Scheduled/Actual Arrival/Departure Time */}
        <div className={"flex flex-row space-x-3"}>
          {/* Actual or Scheduled Departure Time */}
          {journey.firstSeenTime !== undefined && (
            <InfoLine display={"Departed"}>
              <p>{timeFormatter(journey.firstSeenTime)}</p>
            </InfoLine>
          )}
          {!journey.firstSeenTime && firstPlayableEvent && (
            <InfoLine display={"Departs"}>
              <p>~{timeFormatter(firstPlayableEvent.scheduledTime)}</p>
            </InfoLine>
          )}

          {journey.lastSeenTime !== undefined && (
            <InfoLine display={"Arrived"}>
              <p>{timeFormatter(journey.lastSeenTime)}</p>
            </InfoLine>
          )}
          {!journey.lastSeenTime && lastPlayableEvent && (
            <InfoLine display={"Arrives"}>
              <p>~{timeFormatter(lastPlayableEvent.realtimeTime)}</p>
            </InfoLine>
          )}
        </div>
      </InfoText>
    </div>
  );
};
