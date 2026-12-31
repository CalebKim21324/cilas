import { DemoButton, QuietButton, shell } from "./ui";

export default function NotFound() {
  return (
    <main className="night glow grid min-h-svh items-center">
      <div className={shell}>
        <h1 className="text-[clamp(2.125rem,3.9vw,3.25rem)] leading-[1.05] font-[450] tracking-[-0.05em]">
          This slot is empty.
        </h1>
        <p className="mt-4 text-muted">There&apos;s no page at this address.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <DemoButton />
          <QuietButton href="/">Go to the home page</QuietButton>
        </div>
      </div>
    </main>
  );
}
