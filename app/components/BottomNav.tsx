type BottomNavProps = {
  active: "home" | "fight-card" | "picks" | "leaderboard";
};

export default function BottomNav({ active }: BottomNavProps) {
  const links = [
    { href: "/", label: "Home", icon: "🏠", key: "home" },
    { href: "/fight-card", label: "Fights", icon: "🥊", key: "fight-card" },
    { href: "/picks", label: "Picks", icon: "📝", key: "picks" },
    { href: "/leaderboard", label: "Board", icon: "🏆", key: "leaderboard" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 border-t border-blue-900/60 bg-[#081a33]">
      <div className="mx-auto grid max-w-md grid-cols-4 text-center text-xs font-black">
        {links.map((link) => (
          <a
            key={link.key}
            href={link.href}
            className={`p-3 ${
              active === link.key ? "text-blue-400" : "text-slate-400"
            }`}
          >
            <div className="text-lg">{link.icon}</div>
            {link.label}
          </a>
        ))}
      </div>
    </nav>
  );
}