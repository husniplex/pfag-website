import { defineField } from "sanity";

/** Who added this from the staff area (shown read-only in the Studio). */
export const createdBy = defineField({
  name: "createdBy",
  title: "Added by (staff area)",
  type: "string",
  readOnly: true,
  hidden: ({ value }) => !value,
});
