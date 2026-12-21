"""Generate Swedish SEK/litre history from the European Commission's tax-inclusive XLSX."""
from datetime import date, timedelta
from decimal import Decimal, ROUND_HALF_UP
from html.parser import HTMLParser
from io import BytesIO
import json
from pathlib import Path
import re
import sys
from urllib.parse import urljoin, urlsplit
from urllib.request import urlopen
import xml.etree.ElementTree as ET
from zipfile import ZipFile

SOURCE = "https://energy.ec.europa.eu/data-and-analysis/weekly-oil-bulletin_en"
OUTPUT = Path(__file__).resolve().parents[1] / "src/content/fuel.json"
COLUMNS = ["SE_exchange_rate", "SE_price_with_tax_euro95", "SE_price_with_tax_diesel"]


class HistoryLink(HTMLParser):
    url = None

    def handle_starttag(self, tag, attrs):
        href = dict(attrs).get("href") or ""
        if tag == "a" and "history" in href.lower() and ".xlsx" in href.lower():
            url = urljoin(SOURCE, href)
            if urlsplit(url).netloc == "energy.ec.europa.eu" and url.startswith("https:"):
                self.url = url


def download():
    link = HistoryLink()
    with urlopen(SOURCE, timeout=30) as page:
        link.feed(page.read().decode())
    if not link.url:
        raise ValueError("No EU history workbook found")
    with urlopen(link.url, timeout=60) as response:
        return BytesIO(response.read(15_000_000))


def sek(value, rate):
    # Source values are EUR/1,000 litres and EUR per SEK. Remove Excel floating point noise.
    amount = Decimal(value) / Decimal(rate) / 1000
    if not 5 <= amount <= 60:
        raise ValueError("Implausible fuel price")
    return float(amount.quantize(Decimal("0.000001")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def prices(source):
    with ZipFile(source) as book:
        if sum(item.file_size for item in book.infolist()) > 120_000_000:
            raise ValueError("Unexpected workbook size")
        strings = ["".join(el.itertext()) for el in ET.fromstring(book.read("xl/sharedStrings.xml"))]
        rows = ET.fromstring(book.read("xl/worksheets/sheet1.xml")).findall(".//{*}row")

    def read(row):
        cells = {}
        for cell in row.findall("{*}c"):
            key = re.sub(r"\d+$", "", cell.get("r"))
            v = cell.findtext("{*}v")
            cells[key] = strings[int(v)] if cell.get("t") == "s" else v
        return cells

    header = {value: key for key, value in read(rows[0]).items()}
    rate, petrol, diesel = [header[key] for key in COLUMNS]
    units = read(rows[2])
    if units["A"] != "Date" or any(units[key] != "1000 l" for key in [petrol, diesel]):
        raise ValueError("Unexpected units")
    history = []
    for row in rows[3:56]:
        data = read(row)
        day = date(1899, 12, 30) + timedelta(days=int(data["A"]))
        history.append(dict(date=day.isoformat(), bensin=sek(data[petrol], data[rate]),
                            diesel=sek(data[diesel], data[rate])))
    return history[::-1]


def validate(history, previous, today):
    days = [date.fromisoformat(item["date"]) for item in history]
    if len(days) != 53 or any(not 1 <= (b-a).days <= 21 for a,b in zip(days,days[1:])):
        raise ValueError("Incomplete or unordered history")
    if not 0 <= (today - days[-1]).days <= 21:
        raise ValueError("Stale or future bulletin")
    if previous and history[-1]["date"] < previous[-1]["date"]:
        raise ValueError("Refusing to roll back prices")
    for reference in [history[-2]] + previous[-1:]:
        if any(abs(history[-1][key] / reference[key] - 1) > 0.30 for key in ["bensin", "diesel"]):
            raise ValueError("Price change above 30%, review manually")


if __name__ == "__main__":
    history = prices(sys.argv[1] if len(sys.argv) > 1 else download())
    validate(history, json.loads(OUTPUT.read_text()) if OUTPUT.exists() else [], date.today())
    tmp = OUTPUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(history, indent=2) + "\n")
    tmp.replace(OUTPUT)
    print(history[-1])
