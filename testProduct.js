const base = 'http://localhost:3001'

async function test() {
  // 用昨天注册的商家账号登录
  const login = await fetch(`${base}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'shop001', password: '123456' })
  }).then(r => r.json())
  console.log('登录：', login)

  const token = login.token

  // 商家上架一个商品
  const created = await fetch(`${base}/api/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      name: '无线蓝牙耳机',
      description: '降噪效果好，续航持久',
      price: 199.9,
      stock: 50,
      imageUrl: 'https://example.com/earphone.jpg',
      categoryId: 1
    })
  }).then(r => r.json())
  console.log('上架商品：', created)

  // 顾客浏览所有商品（不需要登录）
  const allProducts = await fetch(`${base}/api/products`).then(r => r.json())
  console.log('所有商品：', allProducts)
}

test()