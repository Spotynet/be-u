import type {Metadata} from "next";

export const metadata: Metadata = {
  title: "Antes / Después",
};

export default function Layout({children}: {children: React.ReactNode}) {
  return children;
}
