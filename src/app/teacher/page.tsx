import type { Metadata } from "next";
import TeacherPanel from "@/components/TeacherPanel";

export const metadata: Metadata = {
  title: "선생님 · 한자 놀이터",
};

export default function TeacherPage() {
  return <TeacherPanel />;
}
