import { describe, expect, it } from "vitest";
import { filterFollowedPosts, filterUnseenPosts } from "@/lib/feedState";

describe("feed visibility", () => {
  const posts = [
    { id: "meme-1", organizer: "FindFest AI", category: "Memes" },
    { id: "news-1", organizer: "FindFest AI", category: "News" },
    { id: "person-1", organizer: "Ari", ownerId: "user-ari", category: "Community" },
  ];

  it("shows only posts from followed people or followed Fest channels", () => {
    expect(filterFollowedPosts(posts, new Set(), new Set(["channel:memes"])).map((post) => post.id))
      .toEqual(["meme-1"]);
    expect(filterFollowedPosts(posts, new Set(["user-ari"]), new Set()).map((post) => post.id))
      .toEqual(["person-1"]);
    expect(filterFollowedPosts(posts, new Set(), new Set()).map((post) => post.id)).toEqual([]);
  });

  it("never returns a post already marked as seen", () => {
    expect(filterUnseenPosts(posts, new Set(["meme-1", "person-1"])).map((post) => post.id))
      .toEqual(["news-1"]);
  });
});