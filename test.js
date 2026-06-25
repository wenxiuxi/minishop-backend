const base = 'http://localhost:3001'

async function test() {
  // 注册一个商家账号
  const merchant = await fetch(`${base}/api/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'shop001', password: '123456', role: 'merchant' })
  }).then(r => r.json())
  console.log('商家注册：', merchant)

  // 注册一个顾客账号
  const customer = await fetch(`${base}/api/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'buyer001', password: '123456', role: 'customer' })
  }).then(r => r.json())
  console.log('顾客注册：', customer)

  // 登录测试
  const login = await fetch(`${base}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'shop001', password: '123456' })
  }).then(r => r.json())
  console.log('登录结果：', login)
}

test()