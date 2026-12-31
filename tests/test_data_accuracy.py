import io
import json
import unittest
from datetime import date,timedelta
from app import app

class Accuracy(unittest.TestCase):
    def setUp(self):
        self.c=app.test_client();self.c.get('/')
    def upload(self,content,mode='replace'):
        return self.c.post('/api/import',data={'mode':mode,'file':(io.BytesIO(content.encode()),'test.csv')})
    def data(self,view,q=''):
        r=self.c.get('/api/data',query_string={'view':view,'q':q})
        self.assertEqual(r.status_code,200,r.get_json());return r.get_json()
    def test_stock_import_and_transaction_price(self):
        r=self.upload('SKU,Product Name,Unit Price,Stock Quantity,Category,Threshold,unknown sales\nINV00000010,Mouse,9093,67,Electronics,5,9000\nINV00000002,Notebook,9723,78,Stationery,8,0\n')
        self.assertEqual(r.status_code,200,r.json)
        self.assertEqual(r.json['summary']['stock_units'],145)
        self.assertEqual(r.json['summary']['ignored_columns'],['unknown_sales'])
        self.assertEqual(r.json['summary']['total_products'],2)
        d=self.data('product_options','00000010')['products'][0]
        self.assertEqual(d['qty'],67)
        self.assertEqual(self.data('analytics')['metrics']['revenue'],0)
        r=self.c.post('/api/movement',json={'product':d['id'],'kind':'sale','qty':6,'day':date.today().isoformat(),'unit_price':8500})
        self.assertEqual(r.status_code,200,r.json)
        self.assertEqual(r.json['transaction_value'],51000)
        self.assertEqual(self.data('analytics')['metrics']['revenue'],51000)
        self.assertEqual(self.data('overview')['stats']['stock_units'],139)
        self.assertEqual(self.data('movements')['movements'][0]['price'],8500)
        r=self.upload('code,name,price\nINV00000010,Mouse updated,9000\n','append')
        self.assertEqual(r.status_code,200,r.json)
        d=self.data('product_options','00000010')['products'][0]
        self.assertEqual(d['qty'],61)
        self.assertEqual(d['category'],'Electronics')
        self.assertEqual(self.data('analytics')['metrics']['revenue'],51000)
        r=self.upload('code,name,price,qty\nINV00000010,Mouse updated,9000,20\n','append')
        self.assertEqual(r.status_code,200,r.json)
        self.assertEqual(self.data('product_options','00000010')['products'][0]['qty'],20)
        self.assertEqual(self.data('analytics')['metrics']['revenue'],51000)
        r=self.upload('code,name,price,qty\nA,First,3,4\nA,Duplicate,5,6\n')
        self.assertEqual(r.status_code,400)
        self.assertEqual(self.data('overview')['stats']['active_products'],2)
        self.assertEqual(self.data('analytics')['metrics']['revenue'],51000)
        self.assertEqual(self.upload('code,name,price,qty\nA,Bad,3,-4\n').status_code,400)
        self.assertEqual(self.upload('code,name,price,qty\nA,Blank,3,\n').status_code,400)
        stream=self.c.post('/api/chat/stream',json={'question':'Summarize my inventory and sales.'})
        events=[json.loads(x) for x in stream.get_data(as_text=True).splitlines()]
        self.assertIn('98 units in stock',events[-1]['answer'])
        self.assertIn('51,000.00',events[-1]['answer'])
        self.assertIn('verified database',events[-1]['model'])
    def test_forecast_window(self):
        r=self.upload('code,name,price,qty\nP1,Item,100,20\n')
        self.assertEqual(r.status_code,200,r.json)
        p=self.data('products')['products'][0]
        for d in [date.today(),date.today()-timedelta(days=100)]:
            r=self.c.post('/api/movement',json={'product':p['id'],'kind':'sale','qty':3,'day':d.isoformat()})
            self.assertEqual(r.status_code,200,r.json)
        x=self.data('forecasts')['forecasts'][0]
        self.assertEqual(x['observed_days'],1)
        self.assertEqual(x['demand'],0.7)
    def test_chunked_receipt(self):
        payload=b'code,name,price,qty\nA,Item,10,8\n'
        start=self.c.post('/api/import/start',json={'name':'test.csv','mode':'replace','size':len(payload)}).json
        jid=start['id']
        self.assertEqual(self.c.post('/api/import/chunk/'+jid+'?offset=0',data=payload,content_type='application/octet-stream').status_code,200)
        j=self.c.post('/api/import/finish/'+jid).json
        import time
        for _ in range(100):
            if j['state'] not in ('queued','processing'):break
            time.sleep(.01);j=self.c.get('/api/import/status/'+jid).json
        self.assertEqual(j['state'],'complete',j)
        self.assertEqual(j['summary']['stock_units'],8)

if __name__=='__main__':unittest.main()
