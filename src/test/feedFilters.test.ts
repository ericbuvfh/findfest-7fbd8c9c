import { describe, expect, it } from "vitest";
import { filterFeedPosts } from "@/lib/feedFilters";

const posts = [
  { id: "seen-post", ownerId: "creator-a" },
  { id: "new-followed-post", ownerId: "creator-a" },
  { id: "new-unfollowed-post", ownerId: "creator-b" },
  { id: "external-post" },
];

describe("home feed filtering", () => {
  it("keeps only unseen posts from followed accounts in Following", () => {
    expect(filterFeedPosts(posts, new Set(["seen-post"]), new Set(["creator-a"]), true))
      .toEqual([posts[1]]);
  });

  it("keeps Following empty until an account is followed", () => {
    expect(filterFeedPosts(posts, new Set(), new Set(), true)).toEqual([]);
  });

  it("hides seen posts from For You without recycling them", () => {
    expect(filterFeedPosts(posts, new Set(["seen-post"]), new Set(), false))
      .toEqual(posts.slice(1));
  });
});