"""Generate the public ODbL station index. Run manually, independently of EU prices."""
import json
from pathlib import Path
import sys
import urllib.parse
import urllib.request

QUERY = '[out:json][timeout:90];area["ISO3166-1"="SE"][admin_level=2]->.se;nwr["amenity"="fuel"](area.se);out center;'
url = 'https://overpass-api.de/api/interpreter?' + urllib.parse.urlencode(dict(data=QUERY))
req = urllib.request.Request(url, headers={'User-Agent':'RaknaBilresa/1.0 (https://raknabilresa.se)'})
with open(sys.argv[1]) if len(sys.argv)>1 else urllib.request.urlopen(req,timeout=110) as f:
    data = json.load(f)
stations = []
for element in data['elements']:
    t = element['tags']
    pos = element.get('center',element)
    name = t.get('name') or t.get('brand') or t.get('operator')
    if not name or t.get('access') in ('private','no') or t.get('motor_vehicle') == 'no':
        continue
    fuels = [key for key,tag in [('bensin','fuel:octane_95'),('diesel','fuel:diesel')] if t.get(tag) == 'yes']
    if not fuels and any(t.get(key)=='yes' for key in ['fuel:cng','fuel:lng','fuel:HGV_diesel','fuel:hydrogen']):
        continue
    if not fuels:
        fuels = [key for key,tag in [('bensin','fuel:octane_95'),('diesel','fuel:diesel')] if t.get(tag)!='no']
    if not fuels:
        continue
    street = ' '.join(filter(None,[t.get('addr:street') or t.get('contact:street'),t.get('addr:housenumber')]))
    address = ', '.join(filter(None,[street,t.get('addr:city') or t.get('branch')]))
    stations.append(dict(id=element['type'][0]+str(element['id']),name=name,address=address,
                         lat=round(pos['lat'],5),lon=round(pos['lon'],5),fuels=fuels))
if data.get('remark') or len(stations)<2000:
    raise ValueError('Incomplete station extract')
result = dict(source='© OpenStreetMap contributors, ODbL 1.0', date=data['osm3s']['timestamp_osm_base'][:10],stations=stations)
Path('public/stations.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(stations))
