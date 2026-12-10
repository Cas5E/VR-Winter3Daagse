import { OverlayMode } from "@/components/overlays/overlay-mode";

export default function OverlayLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="overlay-document min-h-screen overflow-hidden bg-transparent">
      <OverlayMode />
      {children}
    </div>
  );
}
