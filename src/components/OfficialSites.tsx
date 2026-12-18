const SITES = [
  { label: "Kepma USA", href: "https://www.kepmausa.com" },
  { label: "Kepma Global", href: "https://www.kepmaguitar.com" },
];

export default function OfficialSites({ className = "" }: { className?: string }) {
  return (
    <nav
      aria-label="Sites oficiais da Kepma"
      className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-2 ${className}`}
    >
      <span className="font-medium">Sites oficiais:</span>
      {SITES.map((site) => (
        <a
          key={site.href}
          href={site.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center underline underline-offset-4 transition-colors hover:text-current focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {site.label}
        </a>
      ))}
    </nav>
  );
}
