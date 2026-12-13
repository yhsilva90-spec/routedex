import fs from 'node:fs';
import path from 'node:path';

const gameDataPath = path.resolve('src/data/gameData.ts');
const content = fs.readFileSync(gameDataPath, 'utf8');

// Extract pokemonId from acquisitions where label starts with "Evolve "
const regex = /"pokemonId":\s*(\d+),[^}]*?"label":\s*"Evolve [^"]+"/g;
const ids = new Set();
let match;
while ((match = regex.exec(content)) !== null) {
  ids.add(Number(match[1]));
}

const ITEM_PT = {
  'thunder-stone': 'Pedra do Trovão',
  'water-stone': 'Pedra da Água',
  'fire-stone': 'Pedra do Fogo',
  'leaf-stone': 'Pedra da Folha',
  'moon-stone': 'Pedra da Lua',
  'sun-stone': 'Pedra do Sol',
  'shiny-stone': 'Pedra Brilhante',
  'dusk-stone': 'Pedra do Anoitecer',
  'dawn-stone': 'Pedra do Despertar',
  'ice-stone': 'Pedra de Gelo',
  'oval-stone': 'Pedra Oval',
  'kings-rock': "King's Rock",
  'metal-coat': 'Metal Coat',
  'dragon-scale': 'Dragon Scale',
  'upgrade': 'Up-Grade',
  'dubious-disc': 'Dubious Disc',
  'protector': 'Protector',
  'electirizer': 'Electirizer',
  'magmarizer': 'Magmarizer',
  'razor-claw': 'Razor Claw',
  'razor-fang': 'Razor Fang',
  'reaper-cloth': 'Reaper Cloth',
  'deep-sea-tooth': 'Deep Sea Tooth',
  'deep-sea-scale': 'Deep Sea Scale',
  'prism-scale': 'Prism Scale',
};

const fmtName = (slug) =>
  ITEM_PT[slug] ||
  slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

function formatDetail(d) {
  if (!d) return '';
  const trigger = d.trigger?.name;
  const parts = [];

  if (trigger === 'level-up') {
    if (d.min_level) parts.push(`Nível ${d.min_level}`);
    else if (d.min_happiness) parts.push('Amizade');
    else if (d.min_beauty) parts.push('Beleza máxima');
    else if (d.known_move) parts.push(`Subir de nível sabendo ${fmtName(d.known_move.name)}`);
    else if (d.known_move_type) parts.push(`Subir de nível com golpe ${fmtName(d.known_move_type.name)}`);
    else if (d.held_item) parts.push(`Subir de nível segurando ${fmtName(d.held_item.name)}`);
    else if (d.location) parts.push(`Subir de nível em ${fmtName(d.location.name)}`);
    else parts.push('Subir de nível');

    if (d.time_of_day === 'day') parts.push('(Dia)');
    else if (d.time_of_day === 'night') parts.push('(Noite)');
    if (d.gender === 1) parts.push('(Fêmea)');
    else if (d.gender === 2) parts.push('(Macho)');
    if (d.needs_overworld_rain) parts.push('(Chuva)');
    if (d.party_species) parts.push(`(com ${fmtName(d.party_species.name)} na equipe)`);
    return parts.join(' ');
  }

  if (trigger === 'use-item') {
    const item = d.item ? fmtName(d.item.name) : 'Item';
    if (d.gender === 1) return `${item} (Fêmea)`;
    if (d.gender === 2) return `${item} (Macho)`;
    return item;
  }

  if (trigger === 'trade') {
    if (d.held_item) return `Troca segurando ${fmtName(d.held_item.name)}`;
    if (d.trade_species) return `Troca por ${fmtName(d.trade_species.name)}`;
    return 'Troca';
  }

  if (trigger === 'shed') {
    return 'Nível 20 (espaço na equipe + Poké Ball)';
  }

  return trigger ? fmtName(trigger) : '';
}

const chainCache = new Map();
async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

function findInChain(node, targetId) {
  const idMatch = node.species.url.match(/\/(\d+)\/$/);
  if (idMatch && Number(idMatch[1]) === targetId) {
    return node.evolution_details;
  }
  for (const child of node.evolves_to || []) {
    const found = findInChain(child, targetId);
    if (found) return found;
  }
  return null;
}

const result = {};
const sortedIds = [...ids].sort((a, b) => a - b);
console.log(`Fetching evolution details for ${sortedIds.length} Pokémon...`);

// Batch in chunks of 10
for (let i = 0; i < sortedIds.length; i += 10) {
  const chunk = sortedIds.slice(i, i + 10);
  await Promise.all(
    chunk.map(async (id) => {
      try {
        const species = await fetchJson(`https://pokeapi.co/api/v2/pokemon-species/${id}/`);
        const chainUrl = species.evolution_chain?.url;
        if (!chainUrl) return;
        let chain = chainCache.get(chainUrl);
        if (!chain) {
          chain = await fetchJson(chainUrl);
          chainCache.set(chainUrl, chain);
        }
        const details = findInChain(chain.chain, id);
        if (details && details.length > 0) {
          const formatted = [...new Set(details.map(formatDetail).filter(Boolean))];
          if (formatted.length > 0) {
            result[id] = formatted.join(' / ');
          }
        }
      } catch (err) {
        console.error(`Failed for #${id}:`, err.message);
      }
    }),
  );
}

const outPath = path.resolve('src/data/evolutionMethods.ts');
const outContent = `// Gerado automaticamente via PokeAPI (scripts/fetch-evolutions.mjs)
export const evolutionMethods: Record<number, string> = ${JSON.stringify(result, null, 2)};
`;
fs.writeFileSync(outPath, outContent, 'utf8');
console.log(`Saved ${Object.keys(result).length} evolution methods to src/data/evolutionMethods.ts`);
