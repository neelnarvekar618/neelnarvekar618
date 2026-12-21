function pack(name, category, id, cls) {
  const colors = [
    "#247044",
    "#c74728",
    "#277498",
    "#ad5523",
    "#95532a",
    "#b73c21",
    "#a66b10",
    "#de5727",
    "#0b8490",
    "#84532d",
    "#543e36",
    "#995039",
    "#cc4438",
    "#27736b",
    "#685395",
  ];
  const color = colors[category % colors.length],
    accent = ["#ffce62", "#ffc0ab", "#b2dfbe", "#f4dfac"][id % 4];
  const words = name.split(" "),
    split = words.length === 1 ? 1 : Math.ceil(words.length / 2);
  const top = words.slice(0, split).join(" "),
    bottom = words.slice(split).join(" ");
  const bottle = [6, 8].includes(category);
  return `<div class="${cls} pack" aria-hidden="true"><svg viewBox="0 0 150 150" width="100%" height="100%">
 <ellipse cx="76" cy="137" rx="48" ry="6" fill="#163825" opacity=".11"/>
 <g transform="rotate(${id % 2 ? 4 : -4} 75 75)">
 <path fill="${color}" d="${bottle ? "M59 10H91V29Q112 36 112 52V129Q112 136 103 136H47Q38 136 38 129V52Q38 36 59 29Z" : "M24 15H126L121 31Q128 75 121 119L126 136H24L29 119Q21 75 29 31Z"}"/>
 <path fill="${accent}" d="${bottle ? "M57 8H93V19H57Z" : "M26 19H124V23H26ZM26 128H124V132H26Z"}"/>
 <path d="M39 35Q33 72 39 117" fill="none" stroke="#fff" opacity=".18" stroke-width="5"/>
 <text x="75" y="48" fill="white" text-anchor="middle" font-size="10" font-weight="800">MR MART</text>
 <rect x="${bottle ? 39 : 26}" y="56" width="${bottle ? 72 : 98}" height="47" fill="#fff7e5"/>
 <g fill="${color}" text-anchor="middle" font-weight="800" font-size="${Math.min(15, (bottle ? 110 : 145) / Math.max(top.length, bottom.length))}">
 <text x="75" y="${bottom ? 76 : 85}">${top}</text><text x="75" y="92">${bottom}</text></g>
 <path fill="${accent}" d="M74 121Q60 121 60 109Q73 109 74 121M76 121Q76 108 90 108Q89 121 76 121"/>
 </g></svg></div>`;
}
