export const NAV_ITEMS = [
  {
    title: "Organizations",
    href: "/organizations",
    permission: "organization:view",
  },
  {
    title: "Projects",
    href: "/projects",
    permission: "projectMgmt:view",
  },
  {
    title: "Products",
    href: "/products",
    permission: "productDev:view",
  },
  {
    title: "Users",
    href: "/users",
    permission: "authorization:view",
  },
  {
    title: "Permissions",
    href: "/permissions",
    permission: "authorization:view",
  },
] as const;
