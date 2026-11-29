def add_transaction(client, title, amount, kind, category, date):
    response = client.post('/api/transactions', json={'title': title, 'amount': amount, 'type': kind, 'category': category, 'date': date})
    assert response.status_code == 201, response.text
    return response.json()['data']['id']


def test_budget_crud_and_spending(client):
    first = add_transaction(client, 'Groceries', '45.90', 'EXPENSE', 'Food', '2026-11-03')
    add_transaction(client, 'Old groceries', '80.00', 'EXPENSE', 'Food', '2026-10-03')
    add_transaction(client, 'Pay', '500.00', 'INCOME', 'Salary', '2026-11-04')
    assert client.get('/api/budgets?month=2026-11').json() == {'data': []}
    assert client.put('/api/budgets/2026-11/Food', json={'amount':'100.00'}).status_code == 200
    row = client.get('/api/budgets?month=2026-11').json()['data'][0]
    assert (row['spent'],row['remaining']) == ('45.90','54.10')
    assert client.put('/api/budgets/2026-11/Food', json={'amount':'40.00'}).status_code == 200
    assert client.get('/api/budgets?month=2026-11').json()['data'][0]['remaining'] == '-5.90'
    assert client.delete(f'/api/transactions/{first}').status_code == 204
    assert client.get('/api/budgets?month=2026-11').json()['data'][0]['spent'] == '0.00'
    assert client.delete('/api/budgets/2026-11/Food').status_code == 204
    assert client.delete('/api/budgets/2026-11/Food').status_code == 404
    assert len(client.get('/api/transactions').json()['data']) == 2


def test_budget_validation(client):
    for category, amount in [('Salary','100'),('Food','0'),('Food','1.001'),('Food',True)]:
        assert client.put(f'/api/budgets/2026-11/{category}',json={'amount':amount}).status_code == 400
    assert client.get('/api/budgets?month=2026-13').status_code == 400


def test_report_totals_and_ranges(client):
    add_transaction(client,'Pay','100.10','INCOME','Salary','2026-11-01')
    add_transaction(client,'Food','20.05','EXPENSE','Food','2026-11-01')
    add_transaction(client,'Bus','5.05','EXPENSE','Transport','2026-11-02')
    add_transaction(client,'Old','999.99','EXPENSE','Food','2026-10-01')
    response=client.get('/api/reports?start=2026-11-01&end=2026-11-30')
    assert response.status_code==200
    report=response.json()
    assert (report['totalIncome'], report['totalExpenses'], report['balance']) == ('100.10','25.10','75.00')
    assert report['categories']==[{'category':'Food','amount':'20.05'},{'category':'Transport','amount':'5.05'}]
    assert report['trend'][0]=={'date':'2026-11-01','income':'100.10','expenses':'20.05'}
    assert client.get('/api/reports?start=2026-12-01&end=2026-11-30').status_code==400
    assert client.get('/api/reports?start=2026-01-01&end=2027-12-31').status_code==400
    assert client.get('/api/reports?start=2026-12-01&end=2026-12-31').json()['balance']=='0.00'
