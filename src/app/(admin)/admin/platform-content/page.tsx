import { AdminContentEditor } from "@/src/components/admin/admin-content-editor";

export default function AdminPlatformContentPage() {
  return <AdminContentEditor settingKey="platform" title="Platform Content" description="The banner picture, the platform sections and the architecture diagram." previewHref="/platform" />;
}
