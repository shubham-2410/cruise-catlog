import { useState, useEffect, useRef } from "react";

export const EMOJI_PRESETS: { emoji: string; name: string }[] = [
  { emoji: "🚤", name: "speedboat" }, { emoji: "⛵", name: "sailboat" }, { emoji: "🛥️", name: "motorboat" },
  { emoji: "⚓", name: "anchor" }, { emoji: "🌊", name: "waves ocean water" }, { emoji: "🐬", name: "dolphin" },
  { emoji: "🐠", name: "fish tropical" }, { emoji: "🌅", name: "sunrise sunset" }, { emoji: "🌴", name: "palm tree island" },
  { emoji: "🥂", name: "champagne toast drinks" }, { emoji: "🍹", name: "cocktail drinks" }, { emoji: "📸", name: "camera photography" },
  { emoji: "🎥", name: "video camera filming" }, { emoji: "🎶", name: "music notes" }, { emoji: "🎁", name: "gift present" },
  { emoji: "🎈", name: "balloon party celebration" }, { emoji: "🎊", name: "confetti celebration" }, { emoji: "🎉", name: "party celebration" }, { emoji: "🔥", name: "fire hot" },
  { emoji: "💎", name: "diamond luxury" }, { emoji: "⭐", name: "star rating" }, { emoji: "🏄", name: "surfing water sport" },
  { emoji: "🤿", name: "diving snorkeling" }, { emoji: "🎣", name: "fishing rod" }, { emoji: "🛶", name: "canoe kayak boat" },
  { emoji: "🌺", name: "hibiscus flower" }, { emoji: "🌸", name: "cherry blossom flower" }, { emoji: "🍾", name: "champagne bottle" },
  { emoji: "🧁", name: "cupcake cake dessert" }, { emoji: "🎂", name: "birthday cake" }, { emoji: "🛡️", name: "shield safety" },
  { emoji: "💡", name: "light bulb idea" }, { emoji: "🔔", name: "bell notification" }, { emoji: "✨", name: "sparkles" },
  { emoji: "🎯", name: "target dart" }, { emoji: "🏖️", name: "beach sand" }, { emoji: "🦀", name: "crab seafood" },
  { emoji: "🐙", name: "octopus sea" }, { emoji: "🦞", name: "lobster seafood" }, { emoji: "🍀", name: "clover lucky" },
  { emoji: "🌈", name: "rainbow colorful" }, { emoji: "☀️", name: "sun sunshine" }, { emoji: "🌙", name: "moon night" },
  { emoji: "❄️", name: "snowflake ice cold" }, { emoji: "🍃", name: "leaves nature" }, { emoji: "🦜", name: "parrot bird" },
  { emoji: "🌻", name: "sunflower" }, { emoji: "🍋", name: "lemon citrus" }, { emoji: "🍓", name: "strawberry fruit" },
  { emoji: "🍕", name: "pizza food" }, { emoji: "☕", name: "coffee hot drink" }, { emoji: "🧃", name: "juice drink" },
  { emoji: "🧊", name: "ice cube cold" }, { emoji: "🥗", name: "salad food" }, { emoji: "🍱", name: "bento box food" },
  { emoji: "🎒", name: "backpack bag" }, { emoji: "👑", name: "crown royal vip" }, { emoji: "🏆", name: "trophy award" },
  { emoji: "🎪", name: "circus tent event" }, { emoji: "🎭", name: "theater arts" }, { emoji: "🧺", name: "basket picnic" },
  { emoji: "🎸", name: "guitar music" }, { emoji: "🥁", name: "drums music" }, { emoji: "🎻", name: "violin music" },
  { emoji: "🛍️", name: "shopping bags" }, { emoji: "💐", name: "bouquet flowers" }, { emoji: "🍦", name: "ice cream dessert" },
  { emoji: "🧴", name: "sunscreen lotion" }, { emoji: "🏊", name: "swimming pool" }, { emoji: "🚣", name: "rowing boat" },
  { emoji: "🌮", name: "taco food" }, { emoji: "🥩", name: "steak meat food" }, { emoji: "🍗", name: "chicken food" },
  { emoji: "🥘", name: "paella food" }, { emoji: "🍷", name: "wine drink" }, { emoji: "🧋", name: "bubble tea drink" },
  { emoji: "🎠", name: "carousel fun" }, { emoji: "🎡", name: "ferris wheel fun" }, { emoji: "🎢", name: "roller coaster" },
  { emoji: "🧲", name: "magnet" }, { emoji: "🎨", name: "art palette" }, { emoji: "🖼️", name: "picture frame" },
];

export function EmojiPicker({ value, onChange, label = "Icon" }: { value: string; onChange: (v: string) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = search.trim()
    ? EMOJI_PRESETS.filter(e => e.name.toLowerCase().includes(search.toLowerCase()) || e.emoji === search)
    : EMOJI_PRESETS;

  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 50);
    else setSearch("");
  }, [open]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  return (
    <div className="space-y-1 flex-shrink-0 relative" ref={ref}>
      {label && <label className="text-xs font-medium text-muted-foreground uppercase">{label}</label>}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-14 h-10 text-center text-2xl rounded-xl bg-secondary border border-transparent hover:border-primary focus:ring-2 focus:ring-primary outline-none flex items-center justify-center"
        title="Pick an emoji"
      >
        {value || <span className="text-muted-foreground text-xs">+</span>}
      </button>

      {open && (
        <div className="absolute z-50 top-full mt-1 left-0 bg-card border border-border rounded-2xl shadow-xl p-3 w-72">
          <input
            ref={searchRef}
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search emoji (e.g. boat, camera…)"
            className="w-full px-3 py-2 mb-2 text-sm rounded-xl bg-secondary border border-border outline-none focus:ring-2 focus:ring-primary"
          />
          {filtered.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              No match — paste your emoji below
            </div>
          ) : (
            <div className="grid grid-cols-8 gap-1 mb-2 max-h-44 overflow-y-auto">
              {filtered.map(({ emoji }) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => { onChange(emoji); setOpen(false); }}
                  className={`text-xl rounded-lg p-1 hover:bg-primary/10 transition-colors ${value === emoji ? "bg-primary/20 ring-1 ring-primary" : ""}`}
                >{emoji}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function InlineEmojiGrid({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [search, setSearch] = useState("");
  const filtered = search.trim()
    ? EMOJI_PRESETS.filter(e => e.name.toLowerCase().includes(search.toLowerCase()) || e.emoji === search)
    : EMOJI_PRESETS;

  return (
    <div className="space-y-2">
      <input
        type="text"
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Search icon (e.g. boat, camera…)"
        className="w-full px-3 py-1.5 text-xs rounded-xl bg-secondary border border-border outline-none focus:ring-2 focus:ring-primary"
      />
      <div className="grid grid-cols-8 gap-1 max-h-32 overflow-y-auto pr-0.5">
        {filtered.length === 0 ? (
          <p className="col-span-8 text-center text-xs text-muted-foreground py-3">No match</p>
        ) : filtered.map(({ emoji }) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onChange(value === emoji ? "" : emoji)}
            className={`text-xl rounded-lg p-1.5 transition-colors ${
              value === emoji
                ? "bg-primary text-primary-foreground ring-2 ring-primary"
                : "hover:bg-primary/10"
            }`}
          >{emoji}</button>
        ))}
      </div>
    </div>
  );
}

export function InlineEmojiPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = search.trim()
    ? EMOJI_PRESETS.filter(e => e.name.toLowerCase().includes(search.toLowerCase()) || e.emoji === search)
    : EMOJI_PRESETS;

  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 50);
    else setSearch("");
  }, [open]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  return (
    <div className="relative flex-shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        title="Pick icon"
        className="w-7 h-7 flex items-center justify-center rounded-lg bg-secondary hover:bg-primary/10 border border-transparent hover:border-primary transition-colors text-base leading-none"
      >
        {value || <span className="text-muted-foreground text-xs leading-none">✦</span>}
      </button>
      {open && (
        <div className="absolute z-50 top-full mt-1 left-0 bg-card border border-border rounded-2xl shadow-xl p-3 w-64">
          <input
            ref={searchRef}
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search (e.g. star, boat…)"
            className="w-full px-3 py-1.5 mb-2 text-xs rounded-xl bg-secondary border border-border outline-none focus:ring-2 focus:ring-primary"
          />
          <div className="grid grid-cols-8 gap-1 max-h-40 overflow-y-auto">
            {filtered.map(({ emoji }) => (
              <button
                key={emoji}
                type="button"
                onClick={() => { onChange(emoji); setOpen(false); }}
                className={`text-lg rounded-lg p-1 hover:bg-primary/10 transition-colors ${value === emoji ? "bg-primary/20 ring-1 ring-primary" : ""}`}
              >{emoji}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
