import { AdminContentEditor } from "@/src/components/admin/admin-content-editor";

export default function AdminConnectorsPage() {
  return <AdminContentEditor settingKey="connectors" title="Connectors" description="The systems listed on the Platform page. Show only those you can deliver." previewHref="/platform#connectors" />;
}
