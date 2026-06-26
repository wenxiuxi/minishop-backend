const base = 'http://localhost:3001'

async function test() {
  // 1. 顾客登录
  const login = await fetch(`${base}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'buyer001', password: '123456' })
  }).then(r => r.json())
  console.log('顾客登录：', login)

  const token = login.token

  // 2. 添加收货地址
  const address = await fetch(`${base}/api/addresses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      receiver: '小温',
      phone: '13800000000',
      province: '广东省',
      city: '深圳市',
      detail: '南山区xx路xx号'
    })
  }).then(r => r.json())
  console.log('添加地址：', address)

  const addressId = address.address.id

  // 3. 下单（买商品id=1，数量2）
  const order = await fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      addressId: addressId,
      items: [
        { productId: 1, quantity: 2 }
      ]
    })
  }).then(r => r.json())
  console.log('下单结果：', order)
}

test()