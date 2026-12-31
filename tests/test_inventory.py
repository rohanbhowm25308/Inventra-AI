import io
import json
import unittest
from app import app

class InventoryRegression(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()
        self.client.get('/')
        response = self.upload('code,name,price\nINV00000010,Zenith Wireless Mouse,9093\nINV00000002,Nova Notebook,9723\n')
        self.assertEqual(response.status_code, 200)

    def upload(self, content, mode='replace'):
        return self.client.post('/api/import', data={'mode':mode,'file':(io.BytesIO(content.encode()), 'test.csv')})

    def data(self, view, q=''):
        response = self.client.get('/api/data', query_string={'view':view,'q':q})
        self.assertEqual(response.status_code, 200)
        return response.get_json()

    def move(self, product, kind, qty):
        return self.client.post('/api/movement', json={'product':product,'kind':kind,'qty':qty,'day':'2026-12-30'})

    def test_suffix_purchase_sale_and_rollback(self):
        p = self.data('product_options','00000010')['products'][0]
        self.assertEqual(p['code'],'INV00000010')
        self.assertEqual(self.move(p['id'],'sale',6).status_code,400)
        self.assertEqual(self.move(p['id'],'purchase',67).status_code,200)
        self.assertEqual(self.data('movements','00000010')['product_options']['products'][0]['qty'],67)
        self.assertEqual(self.move(p['id'],'sale',6).status_code,200)
        self.assertEqual(self.data('analytics')['metrics']['revenue'],54558)
        self.assertEqual(self.data('overview')['stats']['stock_units'],61)
        self.assertEqual(self.upload('code,name,price\nX,Invalid,-1\n').status_code,400)
        self.assertEqual(self.data('product_options','00000010')['products'][0]['qty'],61)
        self.assertEqual(self.data('analytics')['metrics']['revenue'],54558)

    def test_isolation_and_reset(self):
        other = app.test_client()
        other.get('/')
        self.assertEqual(other.get('/api/data?view=overview').get_json()['stats']['total_products'],0)
        self.assertEqual(self.client.post('/api/reset',json={'confirm':True}).status_code,200)
        self.assertEqual(self.data('overview')['stats']['total_products'],0)

    def test_greeting_stream(self):
        response = self.client.post('/api/chat/stream',json={'question':'hoi'})
        lines=[json.loads(line) for line in response.get_data(as_text=True).splitlines()]
        self.assertEqual(lines[-1]['type'],'done')
        self.assertIn('quick reply',lines[-1]['model'])
        self.assertEqual(len(self.client.get('/api/chat/history').get_json()['messages']),2)

if __name__ == '__main__':
    unittest.main()
