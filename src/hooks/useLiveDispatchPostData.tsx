import { create, fromBinary } from "@bufbuild/protobuf";
import { useCallback } from "react";
import { fetchAllPages } from "@/api/pagination.ts";
import {
  type DispatchPostRemoveFrame,
  DispatchPostRemoveFrameSchema,
  type DispatchPostUpdateFrame,
  DispatchPostUpdateFrameSchema,
  UserPlatform,
} from "@/api/proto/event_bus_pb.ts";
import { getDispatchPost, listDispatchPosts } from "@/api/rest/endpoints.ts";
import type { DispatchPost, GeoPosition } from "@/api/rest/model";
import { useNatsSyncedList } from "@/hooks/useNatsSyncedList.tsx";

export type DispatchPostBaseData = {
  name: string;
  pointId: string;
  position: GeoPosition;
  imageUrls: string[];
  difficulty: number;
};

/**
 * Extracts the base data of the given dispatch post.
 * @param post the post to extract the base data of.
 */
const toBaseData = (post: DispatchPost): DispatchPostBaseData => ({
  name: post.name,
  pointId: post.pointId,
  position: post.position,
  imageUrls: post.imageUrls,
  difficulty: post.difficulty,
});

export const useLiveDispatchPostData = (serverId: string, postId?: string) => {
  const removeIdExtractor = useCallback((frame: DispatchPostRemoveFrame) => frame.postId, []);
  const updateDataExtractor = useCallback(
    (frame: DispatchPostUpdateFrame): [string, bigint] => [frame.ids?.dataId ?? "", frame.baseData?.timestamp ?? 0n],
    [],
  );

  const snapshotLoader = useCallback(async (): Promise<[DispatchPostBaseData, DispatchPostUpdateFrame][]> => {
    const dispatchPosts = await fetchAllPages(cursor =>
      listDispatchPosts({ serverId, deleted: false, limit: 100, cursor }),
    );
    return dispatchPosts
      .filter(post => !postId || post.id === postId)
      .map(post => {
        const baseData = toBaseData(post);
        const liveData = create(DispatchPostUpdateFrameSchema, {
          baseData: {
            timestamp: -1n,
          },
          ids: {
            dataId: post.id,
            serverId: post.serverId,
            foreignId: "",
          },
          dispatchPostData: {
            dispatcher: post.dispatcher && {
              id: post.dispatcher.id,
              platform: UserPlatform[post.dispatcher.platform],
            },
          },
        });

        return [baseData, liveData];
      });
  }, [serverId, postId]);
  const baseDataLoader = useCallback(async (id: string): Promise<DispatchPostBaseData> => {
    const post = await getDispatchPost(id);
    return toBaseData(post);
  }, []);

  const updateFrameDecoder = useCallback((data: Uint8Array) => fromBinary(DispatchPostUpdateFrameSchema, data), []);
  const removeFrameDecoder = useCallback((data: Uint8Array) => fromBinary(DispatchPostRemoveFrameSchema, data), []);

  return useNatsSyncedList<DispatchPostBaseData, DispatchPostUpdateFrame, DispatchPostRemoveFrame>({
    key: "dispatch_posts",
    updateTopic: `sit-events.dispatch-post-updates.v1.${serverId}.${postId ?? "*"}`,
    removeTopic: `sit-events.dispatch-post-removals.v1.${serverId}.${postId ?? "*"}`,
    updateFrameDecoder,
    removeFrameDecoder,
    removeIdExtractor,
    updateDataExtractor,
    snapshotLoader,
    baseDataLoader,
  });
};
