import { defineField, defineType } from "sanity";

/** Ghana Premier League match, entered by hand. Used only when the live fixtures feed is not set up. */
export const fixture = defineType({
  name: "fixture",
  title: "GPL fixture",
  type: "document",
  fields: [
    defineField({ name: "home", title: "Home team", type: "string", validation: (r) => r.required() }),
    defineField({ name: "away", title: "Away team", type: "string", validation: (r) => r.required() }),
    defineField({ name: "kickoff", title: "Kick-off", type: "datetime", validation: (r) => r.required() }),
    defineField({ name: "venue", type: "string" }),
    defineField({ name: "round", title: "Matchday", type: "string", description: "For example: Matchday 12" }),
    defineField({ name: "homeScore", title: "Home score (after the match)", type: "number" }),
    defineField({ name: "awayScore", title: "Away score (after the match)", type: "number" }),
  ],
  orderings: [{ title: "Kick-off", name: "kickoffAsc", by: [{ field: "kickoff", direction: "asc" }] }],
  preview: {
    select: { home: "home", away: "away", kickoff: "kickoff" },
    prepare: ({ home, away, kickoff }) => ({
      title: `${home} v ${away}`,
      subtitle: kickoff ? new Date(kickoff).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "",
    }),
  },
});
