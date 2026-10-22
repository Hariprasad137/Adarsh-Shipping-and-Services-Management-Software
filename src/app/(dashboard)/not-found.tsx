import { WorkspaceErrorState } from "@/components/feedback/workspace-states";

export default function DashboardNotFound() {
  return (
    <WorkspaceErrorState
      title="Page not found"
      description="The workspace address may have changed, or you may no longer have access to this page."
      action={{ href: "/dashboard", label: "Return to dashboard" }}
    />
  );
}
