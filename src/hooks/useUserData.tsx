import { useQuery } from "@tanstack/react-query";
import { create, windowedFiniteBatchScheduler } from "@yornaath/batshit";
import { type User as ProtoUser, UserPlatform } from "@/api/proto/event_bus_pb.ts";
import { getUsers } from "@/api/rest/endpoints.ts";
import type { User } from "@/api/rest/model";

/**
 * Maps the given user platform to its corresponding api representation.
 * @param platform the platform to map.
 */
function mapUserPlatform(platform: UserPlatform): User["platform"] {
  switch (platform) {
    case UserPlatform.XBOX:
      return "XBOX";
    case UserPlatform.STEAM:
      return "STEAM";
  }
}

/**
 * Batcher for user details requests.
 */
const userBatcher = create({
  name: "user_load_batcher",
  fetcher: async (users: User[]) => await getUsers({ users }),
  scheduler: windowedFiniteBatchScheduler({ windowMs: 250, maxBatchSize: 100 }),
  resolver: (users, query) => users.find(user => user.id === query.id && user.platform === query.platform),
});

/**
 * Returns a query hook that fetches the user data within a batch request frame.
 * @param user the user to request information of.
 */
export const useUserData = (user: ProtoUser | null | undefined) =>
  useQuery({
    enabled: !!user,
    refetchOnWindowFocus: false,
    staleTime: Number.POSITIVE_INFINITY,
    queryKey: ["user_data", user?.platform, user?.id],
    queryFn: async ({ queryKey }) => {
      const [, platform, id] = queryKey as [string, UserPlatform, string];
      const apiUser: User = { id: id, platform: mapUserPlatform(platform) };
      const userData = await userBatcher.fetch(apiUser);
      if (!userData) {
        throw new Error(`Backend returned no data for user ${apiUser.platform}:${apiUser.id}`);
      }

      return userData;
    },
  });
