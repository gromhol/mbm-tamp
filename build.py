from pathlib import Path
from datetime import date
import csv, json, math, re, shutil
root = Path(__file__).resolve().parent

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
    cycles.append(dict(number=number,date=day or 'Дата не указана',ids=ids,p=[points[k] for k in ids]))
known_dates=[c['date'] for c in cycles if c['date']!='Дата не указана']
if known_dates!=sorted(known_dates): raise ValueError('Даты не соответствуют порядку циклов')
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
