export type FeedPostRef = { id: string; ownerId?: string };

export const filterFeedPosts = <T extends FeedPostRef>(
  posts: readonly T[],
  seenIds: ReadonlySet<string>,
  followedIds: ReadonlySet<string>,
  followingOnly: boolean,
): T[] => posts.filter((post) =>
  !seenIds.has(post.id) && (!followingOnly || (!!post.ownerId && followedIds.has(post.ownerId))),
);