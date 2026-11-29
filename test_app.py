import unittest, tempfile
from pathlib import Path
from contextlib import closing
import app
class Tests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.old=app.DB; app.DB=str(Path(self.tmp.name)/'test.db'); app.init()
    def tearDown(self):
        app.DB=self.old; self.tmp.cleanup()
    def test_languages(self):
        for s in ['અમારા વિસ્તારમાં લાઈટ નથી','અમારા વિસ્તારમાં છેલ્લા બે કલાકથી પાવર નથી','પાવર બંધ છે','बिजली नहीं है','no power']:
            self.assertEqual(app.classify(s)[0],'Outage')
        self.assertEqual(app.classify('live wire')[0],'Hazard')
    def test_queue(self):
        with closing(app.connect()) as c,c:
            for _ in range(2):
                c.execute("INSERT INTO tickets(description,area,category,priority,duration,skill,status) VALUES('no power','North','Outage','Normal',45,'electrical','Assigned')")
            app.recalc(c)
            self.assertEqual([r[0] for r in c.execute('SELECT eta FROM tickets ORDER BY id')],[60,120])
            c.execute('UPDATE teams SET available=0 WHERE id=1'); app.recalc(c)
            self.assertIsNone(c.execute('SELECT eta FROM tickets').fetchone()[0])
if __name__=='__main__': unittest.main()
