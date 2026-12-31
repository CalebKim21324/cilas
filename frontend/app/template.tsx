/** Remounts on every navigation, so each page fades in under the nav bar, which stays put. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
