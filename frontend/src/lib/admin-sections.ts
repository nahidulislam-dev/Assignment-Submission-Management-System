export interface AdminSection {
  href: string;
  title: string;
  description: string;
  /** Permission name that gates this screen on the backend — matches the `permission` passed to `<AdminOnly>` on the page itself. */
  permission: string;
}

export const ADMIN_SECTIONS: AdminSection[] = [
  {
    href: "/admin/users",
    title: "Users & roles",
    description: "Create login accounts and assign the Admin, Teacher, or Student role.",
    permission: "User.View",
  },
  {
    href: "/admin/roles",
    title: "Roles & permissions",
    description: "Create custom roles and control exactly which permissions each role grants.",
    permission: "Role.View",
  },
  {
    href: "/admin/permissions",
    title: "Permissions",
    description: "Define the individual permissions available to grant to a role.",
    permission: "Permission.View",
  },
  {
    href: "/admin/students",
    title: "Students",
    description: "Manage the student roster: profiles, class/section, guardians.",
    permission: "Student.View",
  },
  {
    href: "/admin/guardians",
    title: "Guardians",
    description: "Maintain the guardian directory used to link students to parents.",
    permission: "Guardian.View",
  },
  {
    href: "/admin/academics",
    title: "Classes, sections & subjects",
    description: "Manage the classes/courses and subjects assignments are created against.",
    permission: "SchoolClass.View",
  },
  {
    href: "/admin/teaching",
    title: "Teacher assignments",
    description: "Assign a teacher to a subject so they can create work for it.",
    permission: "SubjectTeacher.View",
  },
];
