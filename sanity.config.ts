"use client";

import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { apiVersion, dataset, projectId } from "./sanity/env";
import { schemaTypes } from "./sanity/schemaTypes";

export default defineConfig({
  name: "pfag",
  title: "PFAG Studio",
  basePath: "/studio",
  projectId: projectId || "not-configured",
  dataset,
  schema: { types: schemaTypes },
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title("PFAG website")
          .items([
            S.listItem()
              .title("Site settings")
              .id("settings")
              .child(S.document().schemaType("settings").documentId("settings")),
            S.divider(),
            S.documentTypeListItem("post").title("News posts"),
            S.documentTypeListItem("resource").title("Resource library"),
            S.documentTypeListItem("event").title("Events"),
            S.documentTypeListItem("fixture").title("GPL fixtures (manual)"),
            S.documentTypeListItem("gallery").title("Photo galleries"),
            S.documentTypeListItem("video").title("Videos"),
            S.divider(),
            S.documentTypeListItem("page").title("About and program pages"),
            S.documentTypeListItem("person").title("Board, staff and Legends"),
          ]),
    }),
  ],
  document: {
    // Site settings is a single document: hide "create new" for it.
    newDocumentOptions: (prev) => prev.filter((t) => t.templateId !== "settings"),
  },
});
