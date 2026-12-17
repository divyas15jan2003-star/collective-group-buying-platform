export type LocationOption = { code: string; name: string };

// Public LGD-derived API. The project README documents these endpoints and their
// stateCode / districtCode filters. Keep the API origin configurable for deployment.
const LOCATION_API = import.meta.env.VITE_LOCATION_API_URL || 'https://india-lgd-index-api.vercel.app/v1';

function normalizeRows(payload: any): LocationOption[] {
  const rows = Array.isArray(payload) ? payload : (payload?.data || payload?.results || payload?.items || []);
  if (!Array.isArray(rows)) return [];
  return rows.map((row: any) => ({
    code: String(row.code ?? row.lgdCode ?? row.lgd_code ?? row.stateCode ?? row.state_code ?? row.districtCode ?? row.district_code ?? row.subdistrictCode ?? row.subdistrict_code ?? row.id ?? ''),
    name: String((typeof row.name === 'object' ? (row.name.en ?? row.name.english ?? '') : row.name) ?? row.nameEnglish ?? row.name_english ?? row.stateName ?? row.stateNameEnglish ?? row.state_name ?? row.districtName ?? row.districtNameEnglish ?? row.district_name ?? row.subdistrictName ?? row.subdistrictNameEnglish ?? row.subdistrict_name ?? row.name_en ?? ''),
  })).filter((row: LocationOption) => row.code && row.name).sort((a: LocationOption, b: LocationOption) => a.name.localeCompare(b.name));
}

async function getOptions(path: string): Promise<LocationOption[]> {
  const response = await fetch(`${LOCATION_API}/${path}`, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Location directory could not be loaded (${response.status}). Please retry.`);
  const rows = normalizeRows(await response.json());
  if (!rows.length) throw new Error('The location directory returned no records. Please retry or contact support.');
  return rows;
}

export const getStates = () => getOptions('states');
export const getDistricts = (stateCode: string) => getOptions(`districts?state=${encodeURIComponent(stateCode)}`);
export const getTaluks = (districtCode: string) => getOptions(`subdistricts?district=${encodeURIComponent(districtCode)}`);
