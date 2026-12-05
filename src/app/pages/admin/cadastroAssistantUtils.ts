import type { Property } from '../../data/properties';
import type { StorageImageItem, StorageVideoItem } from '../../data/supabaseProperties';
import { getCategoryLabel } from './adminConfig';

export type CadastroAssistantForm = {
  category: string;
  unit: string;
  bedrooms: string;
  address: string;
  postcode: string;
  localArea: string;
  region: 'south' | 'north';
  price: string;
  people: string;
  moveInDate: string;
};

export type CadastroAssistantResult = {
  path: string;
  images: StorageImageItem[];
  videos: StorageVideoItem[];
  totalImages: number;
  totalVideos: number;
  nearbyPoints: string[];
};

export const INITIAL_ASSISTANT_FORM: CadastroAssistantForm = {
  category: 'studio',
  unit: '',
  bedrooms: '1',
  address: '',
  postcode: '',
  localArea: '',
  region: 'south',
  price: '',
  people: '2',
  moveInDate: 'Disponível agora',
};

export function simplifyAssistantText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function removeHouseNumber(address: string) {
  return address
    .replace(/^\s*\d+[a-z]?\s+/i, '')
    .replace(/\s+[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\s*$/i, '')
    .trim();
}

export function getAssistantUnitFolder(category: string, unit: string) {
  const trimmedUnit = unit.trim();
  if (!trimmedUnit) return '';
  return category === 'flat' ? `Flat ${trimmedUnit}` : `Room ${trimmedUnit}`;
}

export function selectDiverseMedia<T>(items: T[], limit = 15) {
  if (items.length <= limit) return items;
  const selected: T[] = [];
  const step = (items.length - 1) / (limit - 1);
  for (let index = 0; index < limit; index += 1) {
    selected.push(items[Math.round(index * step)]);
  }
  return selected;
}

const NEARBY_POINTS_BY_AREA: Record<string, string[]> = {
  acton: ['Acton Town Station', 'South Acton Station', 'Acton Park', 'Morrisons Acton', 'Acton High Street', 'Gunnersbury Park'],
  brixton: ['Brixton Station', 'Brixton Village', 'Brockwell Park', 'Brixton Market', 'O2 Academy Brixton', 'Brixton Recreation Centre'],
  camberwell: ['Denmark Hill Station', 'Camberwell Green', 'King’s College Hospital', 'Camberwell Leisure Centre', 'Ruskin Park', 'Camberwell High Street'],
  croydon: ['East Croydon Station', 'West Croydon Station', 'Whitgift Centre', 'Boxpark Croydon', 'Croydon University Hospital', 'Wandle Park'],
  ealing: ['Ealing Broadway Station', 'Ealing Common', 'Ealing Broadway Shopping Centre', 'Walpole Park', 'Ealing Hospital', 'Pitshanger Park'],
  edmonton: ['Edmonton Green Station', 'Edmonton Green Shopping Centre', 'Pymmes Park', 'North Middlesex Hospital', 'Angel Edmonton', 'Edmonton Green Library'],
  enfield: ['Enfield Town Station', 'Enfield Town Centre', 'Enfield Town Park', 'Riverside Shopping Centre', 'Enfield Chase Station', 'Enfield Civic Centre'],
  greenford: ['Greenford Station', 'Greenford Broadway', 'Ruislip Road Retail Park', 'Perivale Park', 'Brent Valley Golf Course', 'Westway Cross Retail Park'],
  lewisham: ['Lewisham Station (estação de trem)', 'Lewisham Shopping Centre (centro comercial)', 'Tesco Lewisham (mercado)', 'Boots Lewisham (farmácia)', 'University Hospital Lewisham (hospital)', 'Ladywell Fields (parque)'],
  mitcham: ['Mitcham Junction Station', 'Mitcham Town Centre', 'Mitcham Common', 'Mitcham Library', 'Mitcham Sports Club', 'Streatham Common'],
  neasden: ['Neasden Station', 'Neasden Shopping Centre', 'Gladstone Park', 'Wembley Park Station', 'Brent Cross Shopping Centre', 'Neasden Temple'],
  norwood: ['West Norwood Station', 'West Norwood Health and Leisure Centre', 'Norwood Road', 'West Norwood Library', 'Norwood Park', 'Crystal Palace Park'],
  streatham: ['Streatham Station', 'Streatham High Road', 'Streatham Common', 'Streatham Ice and Leisure Centre', 'Tooting Bec Common', 'Streatham Vale'],
  tooting: ['Tooting Broadway Station', 'Tooting Bec Station', 'Tooting Market', 'St George’s Hospital', 'Tooting Bec Common', 'Wandsworth Common'],
  wembley: ['Wembley Park Station', 'Wembley Stadium', 'London Designer Outlet', 'Wembley Central Station', 'Fryent Country Park', 'Wembley High Road'],
  willesden: ['Willesden Green Station', 'Willesden Junction Station', 'Willesden High Road', 'Roundwood Park', 'Dollis Hill Park', 'Brent Cross Shopping Centre'],
};

export function getNearbyPointSuggestions(localArea: string, postcode: string) {
  const area = simplifyAssistantText(localArea);
  const known = Object.entries(NEARBY_POINTS_BY_AREA).find(([key]) => area.includes(key));
  if (known) return known[1];
  const district = postcode.trim().toUpperCase();
  return district
    ? [
        `Estação de trem próxima de ${localArea || district}`,
        `Mercado próximo de ${localArea || district}`,
        `Farmácia próxima de ${localArea || district}`,
        `Centro comercial em ${localArea || district}`,
        `Hospital ou centro de saúde próximo de ${localArea || district}`,
        `Parque próximo de ${localArea || district}`,
      ]
    : [];
}

export function getAssistantType(category: string, bedrooms: string) {
  if (category === 'flat') {
    const count = Number(bedrooms) || 1;
    return `${count} bedroom flat`;
  }

  return getCategoryLabel(category);
}

function getAssistantTitle(form: CadastroAssistantForm) {
  const type = getAssistantType(form.category, form.bedrooms);
  const unit = form.unit.trim();
  const postcode = form.postcode.trim().toUpperCase();
  return [type, unit, postcode ? `- ${postcode}` : ''].filter(Boolean).join(' ');
}

function getAssistantLongDescription(form: CadastroAssistantForm) {
  const type = getAssistantType(form.category, form.bedrooms);
  const price = form.price.trim()
    ? `£${form.price.trim().replace(/^£/, '')}/week`
    : 'Preço sob consulta';
  const availability = form.moveInDate.trim() || 'Disponível agora';
  const isFlat = form.category === 'flat';

  return [
    '✨ Destaques do imóvel:',
    '',
    `🏡 ${type}`,
    '',
    isFlat ? `🛏️ Ideal para até ${form.people || '2'} pessoas` : '🛏️ Quarto funcional e confortável',
    '',
    isFlat ? '🍳 Cozinha privativa e funcional' : '🍳 Cozinha compartilhada e equipada',
    '',
    isFlat ? '🛁 Banheiro privativo' : '🛁 Banheiro conforme configuração do imóvel',
    '',
    'Ambiente confortável, prático e bem localizado',
    '',
    'Contrato seguro e sem burocracia',
    '',
    availability,
    '',
    'Para entrar:',
    '',
    '- 2 semanas de depósito',
    '- 2 semanas de aluguel',
    '',
    `💰 ${price}`,
  ].join('\n');
}

export function createAssistantFormFromProperty(property: Omit<Property, 'id'>) {
  return {
    category: property.category || 'studio',
    unit: '',
    bedrooms: String(property.bedrooms || 1),
    address: property.address || '',
    postcode: property.postcode || '',
    localArea: property.localArea || '',
    region: property.region.toLowerCase().includes('north') ? 'north' : 'south',
    price: String(Number(property.price.replace(/[^\d.]/g, '')) || ''),
    people: String(property.people || 2),
    moveInDate: property.moveInDate || 'Disponível agora',
  } satisfies CadastroAssistantForm;
}

export function applyAssistantToProperty(
  current: Omit<Property, 'id'>,
  form: CadastroAssistantForm,
  result: CadastroAssistantResult | null
) {
  const type = getAssistantType(form.category, form.bedrooms);
  const title = getAssistantTitle(form);
  const price = form.price.trim()
    ? `£${form.price.trim().replace(/^£/, '')}/week`
    : current.price;
  const images = result?.images.map((item) => item.url) || [];
  const video = result?.videos[0]?.url || current.video || '';
  const area = form.localArea.trim();
  const postcode = form.postcode.trim().toUpperCase();

  return {
    ...current,
    title: title || current.title,
    type,
    category: form.category,
    address: form.address.trim() || current.address,
    postcode: postcode || current.postcode,
    localArea: area || current.localArea,
    region: form.region === 'north' ? 'North London' : 'South London',
    price,
    people: Number(form.people) || current.people,
    bedrooms:
      form.category === 'flat' ? Number(form.bedrooms) || current.bedrooms : current.bedrooms,
    bathrooms: current.bathrooms || 1,
    furnishing: 'Mobiliado',
    moveInDate: form.moveInDate || current.moveInDate,
    description:
      form.category === 'flat'
        ? `${type} em ${area || 'Londres'}${postcode ? ` (${postcode})` : ''}, ideal para até ${form.people || '2'} pessoas.`
        : `${type} em ${area || 'Londres'}${postcode ? ` (${postcode})` : ''}, com boa localização e processo simples.`,
    longDescription: getAssistantLongDescription(form),
    images: images.length ? images : current.images,
    image: images[0] || current.image,
    video,
    nearbyStations: result?.nearbyPoints?.length ? result.nearbyPoints : current.nearbyStations,
    listed: true,
    available: true,
    status: 'available',
  } satisfies Omit<Property, 'id'>;
}
