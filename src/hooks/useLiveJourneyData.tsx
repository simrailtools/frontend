import { create, fromBinary } from "@bufbuild/protobuf";
import { useCallback } from "react";
import {
  type JourneyRemoveFrame,
  JourneyRemoveFrameSchema,
  type JourneyUpdateFrame,
  JourneyUpdateFrameSchema,
  UserPlatform,
} from "@/api/proto/event_bus_pb.ts";
import { getJourney, listActiveJourneys } from "@/api/rest/endpoints.ts";
import type { JourneyTransport } from "@/api/rest/model";
import { useNatsSyncedList } from "@/hooks/useNatsSyncedList";

/**
 * Terminal stop place data of a journey.
 */
type JourneyTerminalStopPlace = {
  id: string;
  name: string;
};

/**
 * Base data of a journey.
 */
export type JourneyBaseData = {
  origin: JourneyTerminalStopPlace;
  destination: JourneyTerminalStopPlace;
  transport: JourneyTransport;
};

export const useLiveJourneyData = (serverId: string, journeyId?: string) => {
  const removeIdExtractor = useCallback((frame: JourneyRemoveFrame) => frame.journeyId, []);
  const updateDataExtractor = useCallback(
    (frame: JourneyUpdateFrame): [string, bigint] => [frame.ids?.dataId ?? "", frame.baseData?.timestamp ?? 0n],
    [],
  );

  const snapshotLoader = useCallback(async (): Promise<[JourneyBaseData, JourneyUpdateFrame][]> => {
    const activeJourneys = await listActiveJourneys({ serverId });
    return activeJourneys
      .filter(({ journey }) => !journeyId || journey.id === journeyId)
      .map(({ journey, live }) => {
        const baseData: JourneyBaseData = {
          origin: {
            id: journey.origin.point.id,
            name: journey.origin.point.name,
          },
          destination: {
            id: journey.destination.point.id,
            name: journey.destination.point.name,
          },
          transport: journey.transport,
        };
        const liveData = create(JourneyUpdateFrameSchema, {
          baseData: {
            timestamp: -1n,
          },
          ids: {
            dataId: journey.id,
            serverId: journey.serverId,
            foreignId: "",
          },
          journeyData: {
            speed: live.speed,
            position: {
              latitude: live.position.latitude,
              longitude: live.position.longitude,
            },
            driver: live.driver && {
              id: live.driver.id,
              platform: UserPlatform[live.driver.platform],
            },
            nextSignal: live.nextSignal && {
              name: live.nextSignal.id,
              distanceMeters: live.nextSignal.distance,
              maxSpeedKmh: live.nextSignal.maxSpeed,
            },
            currentPointId: undefined,
          },
        });

        return [baseData, liveData];
      });
  }, [journeyId, serverId]);
  const baseDataLoader = useCallback(async (id: string): Promise<JourneyBaseData> => {
    const journey = await getJourney(id);
    const firstPoint = journey.events[0].point;
    const lastPoint = journey.events[journey.events.length - 1].point;
    return {
      origin: {
        id: firstPoint.id,
        name: firstPoint.name,
      },
      destination: {
        id: lastPoint.id,
        name: lastPoint.name,
      },
      transport: journey.transport,
    };
  }, []);

  const updateFrameDecoder = useCallback((data: Uint8Array) => fromBinary(JourneyUpdateFrameSchema, data), []);
  const removeFrameDecoder = useCallback((data: Uint8Array) => fromBinary(JourneyRemoveFrameSchema, data), []);

  return useNatsSyncedList<JourneyBaseData, JourneyUpdateFrame, JourneyRemoveFrame>({
    key: "journeys",
    updateTopic: `sit-events.journey-updates.v1.${serverId}.${journeyId ?? "*"}`,
    removeTopic: `sit-events.journey-removals.v1.${serverId}.${journeyId ?? "*"}`,
    updateFrameDecoder,
    removeFrameDecoder,
    removeIdExtractor,
    updateDataExtractor,
    snapshotLoader,
    baseDataLoader,
  });
};
