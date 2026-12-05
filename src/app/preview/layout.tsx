import { redirect } from "next/navigation";
import { Urbanist } from "next/font/google";
import { getSession } from "@/lib/auth";
import { getPreviewOrgName } from "@/modules/preview-erp/service";
import { PreviewChrome } from "./_components/preview-chrome";
import "@/styles/cadra-system.css";

const urbanist = Urbanist({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--pulse-font-urbanist" });

export const metadata = {
  title: "Preview · Adarsh Shipping",
};

export default async function PreviewLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  if (!session.user.orgId) redirect("/setup");

  const orgName = await getPreviewOrgName(session.user.orgId);

  return (
    <div className={urbanist.variable}>
      <PreviewChrome orgName={orgName} userName={session.user.name ?? "User"}>
        {children}
      </PreviewChrome>
    </div>
  );
}
