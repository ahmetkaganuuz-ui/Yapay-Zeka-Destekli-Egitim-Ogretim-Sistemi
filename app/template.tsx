/** Sayfa geçişlerinde yumuşak açılış (globals.css: .page-enter). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
