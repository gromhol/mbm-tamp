from pathlib import Path
from datetime import date, datetime, timedelta, timezone
from urllib.request import urlopen, Request
from urllib.parse import urlencode
import csv, json, math, re, shutil, os
root = Path(__file__).resolve().parent
BASE_DATE = '2026-11-24'
# Centre of the monitoring site in WGS84 (from the existing map projection).
# Weather coordinates never enter the geodetic calculations.
LATITUDE, LONGITUDE = 55.72829, 37.70611
MSK = timezone(timedelta(hours=3))


def finite_number(v):
    return isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)


def request_weather(endpoint, first, last, source):
    params = dict(latitude=LATITUDE, longitude=LONGITUDE, timezone='Europe/Moscow',
                  start_date=first.isoformat(), end_date=last.isoformat(),
                  hourly='temperature_2m,precipitation,snowfall,rain,showers,weather_code')
    if source == 'archive':
        params['models'] = 'era5'
        params['hourly'] = 'temperature_2m,precipitation,snowfall,rain,weather_code'
    # Optional commercial credentials are read from the build environment only.
    api_key = os.environ.get('OPEN_METEO_API_KEY')
    if api_key:
        endpoint = endpoint.replace('https://', 'https://customer-', 1)
        params['apikey'] = api_key
    url = endpoint + '?' + urlencode(params)
    with urlopen(Request(url, headers={'User-Agent':'FenceMonitor/19'}), timeout=12) as response:
        data = json.load(response)
    h = data['hourly']
    lookup = {t:i for i,t in enumerate(h['time'])}
    result = {}
    def value(key, i):
        values = h.get(key, [])
        v = values[i] if i < len(values) else None
        return v if finite_number(v) else None
    # Hourly temperature is instantaneous; hourly precipitation is the preceding hour.
    # Average T(10:00), T(11:00); precipitation at 11:00 describes 10:00–11:00.
    for offset in range((last-first).days+1):
        day = (first+timedelta(days=offset)).isoformat()
        i, j = lookup.get(day+'T10:00'), lookup.get(day+'T11:00')
        if i is None or j is None:
            continue
        t1,t2 = value('temperature_2m',i),value('temperature_2m',j)
        amount = value('precipitation',j)
        if t1 is None or t2 is None or amount is None or amount < 0:
            continue
        snow, rain, showers = (value(k,j) for k in ('snowfall','rain','showers'))
        code = value('weather_code',j)
        if amount == 0:
            kind = 'none'
        else:
            has_snow = snow is not None and snow > 0
            has_rain = any(v is not None and v > 0 for v in (rain,showers))
            if has_snow and has_rain: kind = 'mixed'
            elif has_snow: kind = 'snow'
            elif has_rain: kind = 'rain'
            elif code in (71,73,75,77,85,86): kind = 'snow'
            elif code in (51,53,55,56,57,61,63,65,66,67,80,81,82): kind = 'rain'
            else: kind = 'precip'
        result[day] = dict(temperature=round((t1+t2)/2,1),precipitation=kind,source=source)
    return result


def attach_weather(cycles, now=None):
    now = now or datetime.now(MSK)
    today = now.date()
    if os.environ.get('FENCE_WEATHER_DISABLED') == '1':
        for c in cycles: c['weather'] = None
        return
    days = {date.fromisoformat(c['date']) for c in cycles if c['number'] != 0}
    # Never present a future forecast as weather during a completed survey.
    days = {d for d in days if d < today or (d == today and now.hour >= 11)}
    found = {}
    archive = 'https://archive-api.open-meteo.com/v1/archive'
    historical = 'https://historical-forecast-api.open-meteo.com/v1/forecast'
    forecast = 'https://api.open-meteo.com/v1/forecast'
    def fetch(dates, endpoint, source):
        # Batch by calendar month, avoiding a long continuous archive request.
        groups = {}
        for d in sorted(dates):
            groups.setdefault((d.year,d.month),[]).append(d)
        for group in groups.values():
            try:
                records = request_weather(endpoint, group[0], group[-1], source)
                for d in group:
                    if d.isoformat() in records:
                        found[d.isoformat()] = records[d.isoformat()]
            except Exception as exc:
                print(f'Weather warning ({source}, {group[0]}): {type(exc).__name__}')
    older = {d for d in days if (today-d).days >= 7}
    fetch(older,archive,'archive')
    pending = {d for d in days if d.isoformat() not in found}
    # The archive may lag the newest survey. Historical model runs are preliminary.
    fetch(pending,historical,'historical_forecast')
    pending = {d for d in days if d.isoformat() not in found and (today-d).days <= 7}
    fetch(pending,forecast,'recent_model')
    for c in cycles:
        c['weather'] = found.get(c['date']) if c['number'] else None
    print(f'Weather available for {len(found)} of {len(days)} completed repeat dates')


def read_points(path):
    points = {}
    for line in path.read_text(encoding='utf-8-sig').splitlines():
        if not line.strip(): continue
        row = next(csv.reader([line])) if ',' in line else line.split()
        if len(row) not in (4,5): raise ValueError(f'{path.name}: требуется 4 или 5 полей: {row}')
        key = row[0].strip().upper()
        if not re.fullmatch(r'[A-Z0-9_-]+',key) or key in points: raise ValueError(f'{path.name}: неверная/повторная точка {key}')
        values = [float(x) for x in row[1:4]]
        if not all(math.isfinite(x) for x in values): raise ValueError(f'{path.name}: некорректные координаты')
        points[key] = values
    return points

files = {}
for path in sorted((root/'data').iterdir()):
    if path.suffix.lower() not in ('.csv','.txt'): continue
    match = re.fullmatch(r'cycle_(\d+)(?:_(\d{4}-\d{2}-\d{2}))?\.(?:csv|txt)',path.name,re.I)
    if not match: raise ValueError(f'Неверное имя файла: {path.name}')
    number, day = int(match[1]), match[2]
    if number in files or (number != 0 and not day): raise ValueError(f'Повтор номера или отсутствует дата: {path.name}')
    if day: date.fromisoformat(day)
    files[number] = (path,day)
if 0 not in files: raise ValueError('Отсутствует нулевой цикл')
if sorted(files)!=list(range(len(files))): raise ValueError('Пропущен номер цикла')
ids = list(read_points(files[0][0]))
if not ids: raise ValueError('Нулевой цикл пуст')
cycles=[]
for number,(path,day) in sorted(files.items()):
    points=read_points(path)
    if set(points)!=set(ids): raise ValueError(f'{path.name}: отсутствуют {sorted(set(ids)-set(points))}; лишние {sorted(set(points)-set(ids))}')
    cycles.append(dict(number=number,date=day or BASE_DATE,ids=ids,p=[points[k] for k in ids]))
known_dates=[c['date'] for c in cycles if c['date']!='Дата не указана']
if known_dates!=sorted(known_dates): raise ValueError('Даты не соответствуют порядку циклов')
# Weather enrichment is optional; geodetic validation remains mandatory.
try:
    attach_weather(cycles)
except Exception as exc:
    print(f'Weather unavailable: {type(exc).__name__}')
    for c in cycles: c['weather'] = None
s=(root/'index.html').read_text(encoding='utf-8')
s,n=re.subn(r'/\* DATA_START \*/.*?/\* DATA_END \*/',lambda _: '/* DATA_START */'+json.dumps(cycles,ensure_ascii=False,allow_nan=False)+'/* DATA_END */',s,flags=re.S)
if n!=1: raise ValueError('Не найден блок данных')
# Print module is loaded after the existing inline dashboard script.
# The dashboard source, coordinate transformation and calculations are unchanged.
module = root/'print-report.js'
if not module.is_file(): raise ValueError('Отсутствует print-report.js')
if 'src="print-report.js"' not in s:
    s,n=re.subn(r'</html\s*>\s*$', '<script src="print-report.js"></script>\n</html>',s,flags=re.I)
    if n!=1: raise ValueError('Не найден закрывающий тег html')
(root/'_site').mkdir(exist_ok=True)
(root/'_site/index.html').write_text(s,encoding='utf-8')
shutil.copyfile(module,root/'_site/print-report.js')
print(f'Validated and built {len(cycles)} cycles, {len(ids)} points; full print report enabled')
