import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { OcrWorkspace } from "@/modules/additional-services/components/ocr-workspace";

export const metadata = {
  title: "Document OCR | Additional Services | Adarsh Shipping",
};

export default async function DocumentOcrPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  if (!session.user.orgId) redirect("/setup");

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="mnx-heading-1">Document OCR</h1>
        <p className="text-sm font-medium text-mono-muted">
          Reads a whole scanned PDF or photo in one pass using a local Unlimited-OCR model. Runs on this machine&apos;s GPU — no data leaves it.
        </p>
      </div>
      <OcrWorkspace />
    </div>
  );
}
