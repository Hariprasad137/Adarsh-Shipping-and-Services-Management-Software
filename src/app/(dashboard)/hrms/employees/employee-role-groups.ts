export type UserRoleName =
  "Director" | "Admin" | "Management" | "Manager" | "TL" | "HR" | "Employee";

export const ROLE_GROUPS = [
  { key: "Director", label: "Directors" },
  { key: "Admin", label: "Admins" },
  { key: "Management", label: "Management" },
  { key: "Manager", label: "Managers" },
  { key: "TL", label: "Team Leads" },
  { key: "HR", label: "HR" },
  { key: "Employee", label: "Employees" },
] as const;

export const GROUP_ORDER: UserRoleName[] = [
  "Director",
  "Admin",
  "Management",
  "Manager",
  "TL",
  "HR",
  "Employee",
];

export function rankForRole(roleName: string) {
  const index = GROUP_ORDER.indexOf(roleName as UserRoleName);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

export function primaryRoleFor(user: { roles: { role: { name: string } }[] }) {
  const roleNames = user.roles.map((entry) => entry.role.name);
  return (
    [...roleNames].sort((left, right) => rankForRole(left) - rankForRole(right))[0] ?? "Employee"
  );
}
