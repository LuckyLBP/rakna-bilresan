import unittest
from datetime import date, timedelta
from scripts.fuel_prices import HistoryLink, sek, validate


class BulletinTest(unittest.TestCase):
    def test_workbook_selection(self):
        link = HistoryLink()
        link.feed('<a href="/files/latest.xlsx"></a><a href="/files/History.xlsx"></a>')
        self.assertEqual(link.url, 'https://energy.ec.europa.eu/files/History.xlsx')

    def test_conversion_and_rounding(self):
        self.assertEqual(sek("1613.1603418500642", "8.8562192799893732E-2"), 18.22)
        self.assertEqual(sek("1958.4643315768501", "8.8562192799893732E-2"), 22.11)
        with self.assertRaises(ValueError):
            sek("1.61", "0.09")

    def test_incomplete_stale_future_or_outlier_prices_are_rejected(self):
        today = date(2026, 12, 21)
        history = [dict(date=str(today-timedelta(weeks=i)), bensin=18, diesel=22)
                   for i in range(53,0,-1)]
        validate(history, [], today)
        for sample, day in [(history[1:], today), (history, today+timedelta(days=30)),
                            (history, today-timedelta(days=8)),
                            (history[:-1]+[dict(history[-1], diesel=40)], today)]:
            with self.assertRaises(ValueError):
                validate(sample, [], day)
