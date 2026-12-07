import { requireStaff } from "@/lib/staff/auth";
import { NotConnected } from "../../_content";
import NewsForm from "../NewsForm";

export const metadata = { title: "Write a story" };

export default async function NewStory() {
  await requireStaff("content");
  return (
    <>
      <div className="stitle"><h1>Write a story</h1></div>
      <NotConnected />
      <section className="scard"><NewsForm /></section>
    </>
  );
}
