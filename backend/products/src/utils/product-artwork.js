function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function artworkFor(name, type) {
  const label = escapeXml(name.length > 34 ? `${name.slice(0, 31)}...` : name);
  const category = escapeXml(type.toUpperCase());
  const shapes = /monitor|webcam|capture|streaming/.test(type)
    ? '<rect x="205" y="91" width="230" height="152" rx="14"/><path d="M320 244v42m-55 8h110"/>'
    : /keyboard|cable|memory|motherboard|expansion/.test(type)
      ? '<rect x="190" y="127" width="260" height="115" rx="16"/><path d="M216 153h22m17 0h22m17 0h22m17 0h22m17 0h22m17 0h22M216 181h22m17 0h22m17 0h22m17 0h22m17 0h22m17 0h22M230 210h180"/>'
      : /mouse|controller|audio|headphones/.test(type)
        ? '<path d="M320 88c-54 0-84 39-84 91v53c0 31 25 56 56 56h56c31 0 56-25 56-56v-53c0-52-30-91-84-91Z"/><path d="M320 91v63m-88 30h-23v52h23m176-52h23v52h-23"/>'
        : /cpu|storage|ssd|hdd|thermal|wifi/.test(type)
          ? '<rect x="230" y="99" width="180" height="180" rx="24"/><rect x="270" y="139" width="100" height="100" rx="10"/><path d="M255 80v19m40-19v19m50-19v19m40-19v19m-130 180v19m40-19v19m50-19v19m40-19v19M210 125h20m-20 45h20m-20 50h20m-20 45h20m180-140h20m-20 45h20m-20 50h20m-20 45h20"/>'
          : '<rect x="230" y="82" width="180" height="212" rx="22"/><path d="M265 120h110m-110 32h110m-110 32h68"/><circle cx="320" cy="251" r="13"/>';
  const hash = Array.from(`${type}:${name}`).reduce(
    (value, character) => (Math.imul(value, 31) + character.charCodeAt(0)) >>> 0,
    7,
  );
  const palettes = [
    ["#172554", "#38bdf8", "#e0f2fe"],
    ["#312e81", "#a78bfa", "#ede9fe"],
    ["#064e3b", "#34d399", "#d1fae5"],
    ["#7c2d12", "#fb923c", "#ffedd5"],
    ["#881337", "#fb7185", "#ffe4e6"],
    ["#1f2937", "#facc15", "#fef9c3"],
  ];
  const [background, accent, foreground] = palettes[hash % palettes.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${background}"/><stop offset="1" stop-color="#09090b"/></linearGradient></defs><rect width="640" height="480" rx="32" fill="url(#bg)"/><circle cx="${90 + (hash % 460)}" cy="${70 + (hash % 100)}" r="${95 + (hash % 60)}" fill="${accent}" opacity=".16"/><g fill="none" stroke="${accent}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">${shapes}</g><text x="40" y="365" fill="${foreground}" font-family="Arial,sans-serif" font-size="17" font-weight="700" letter-spacing="3">${category}</text><text x="40" y="405" fill="white" font-family="Arial,sans-serif" font-size="23" font-weight="700">${label}</text><text x="40" y="445" fill="${foreground}" font-family="Arial,sans-serif" font-size="12" letter-spacing="4">CRADLE. DIRECT COLLECTION</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

module.exports = artworkFor;
