import { AdminNav } from "@/components/admin-nav";
import { Screen } from "@/components/setara/screen";

/** Title and sub-navigation for every admin page. Access is checked by each page with `requireAdmin()`. */
export default function UrusLayout({ children }: LayoutProps<"/urus">) {
  return (
    <Screen title="Urus" eyebrow="Admin">
      <AdminNav />
      {children}
    </Screen>
  );
}
