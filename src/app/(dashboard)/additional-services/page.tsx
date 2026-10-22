import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ADDITIONAL_SERVICES } from "@/modules/additional-services/catalog";

export const metadata = {
  title: "Additional Services | Adarsh Shipping",
};

export default async function AdditionalServicesPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  if (!session.user.orgId) redirect("/setup");

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="mnx-heading-1">Additional Services</h1>
        <p className="text-sm font-medium text-mono-muted">
          Standalone utility tools that aren&apos;t tied to one business module.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ADDITIONAL_SERVICES.map((service) => {
          const isAvailable = service.status === "available";
          const card = (
            <Card variant={isAvailable ? "interactive" : "flat"} pad="md" className={!isAvailable ? "opacity-70" : undefined}>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <CardTitle>{service.label}</CardTitle>
                {!isAvailable ? <Badge variant="secondary">Coming soon</Badge> : null}
              </CardHeader>
              <CardContent>
                <p className="text-sm text-mono-muted">{service.description}</p>
              </CardContent>
            </Card>
          );

          return isAvailable ? (
            <Link key={service.id} href={service.href}>
              {card}
            </Link>
          ) : (
            <div key={service.id}>{card}</div>
          );
        })}
      </div>
    </div>
  );
}
