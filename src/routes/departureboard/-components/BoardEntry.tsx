import type { FC } from "react";
import type { BoardEntry as BoardEntryData, Point } from "@/api/rest/model";
import { BoardDestinationInfo } from "@/routes/departureboard/-components/BoardDestinationInfo.tsx";
import { BoardPlatformInfo } from "@/routes/departureboard/-components/BoardPlatformInfo.tsx";
import { BoardTimeInfo } from "@/routes/departureboard/-components/BoardTimeInfo.tsx";
import { BoardTrainInfo } from "@/routes/departureboard/-components/BoardTrainInfo.tsx";
import { BoardViaInfo } from "@/routes/departureboard/-components/BoardViaInfo.tsx";

type BoardEntryProps = {
  isFreight: boolean;
  entry: BoardEntryData;
  currentPoint: Point;
};

export const BoardEntry: FC<BoardEntryProps> = ({ isFreight, entry, currentPoint }) => (
  <li className={"even:bg-gray-100 overflow-hidden"}>
    <div className={"p-4"}>
      <div className={"flex flex-col w-full"}>
        <div className={"flex flex-row"}>
          <BoardTimeInfo time={entry.scheduledTime} />
          <BoardTrainInfo isFreight={isFreight} isEventCancelled={entry.cancelled} transport={entry.transport} />
          <BoardDestinationInfo currentPointName={currentPoint.name} via={entry.via} />
          <BoardPlatformInfo scheduledStop={entry.scheduledPassengerStop} realtimeStop={entry.realtimePassengerStop} />
        </div>
        <div className={"flex flex-row items-center mt-1"}>
          <BoardTimeInfo time={entry.realtimeTime} scheduledTime={entry.scheduledTime} />
          <BoardViaInfo via={entry.via} />
        </div>
      </div>
    </div>
  </li>
);
