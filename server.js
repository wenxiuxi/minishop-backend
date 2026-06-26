const express = require('express')
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const cors = require('cors')

const app = express()
//创建一个实例，后面所有 prisma.user.create、prisma.user.findUnique 都是通过它来操作数据库。
const prisma = new PrismaClient()
//secret值是自己随便定义的字符
const SECRET = 'minishop_secret_key'

//cors() 就是告诉浏览器："这个后端允许被其他端口的网页访问"，解除这个限制。
app.use(cors())
//必须写这个，让后端能读懂前端发来的json数据
app.use(express.json())

// 注册
//role用来区分商家与用户
app.post('/api/register', async (req, res) => {
  const { username, password, role } = req.body

  // 检查角色是否合法
  if (role !== 'customer' && role !== 'merchant') {
    return res.status(400).json({ message: 'role必须是customer或merchant' })
  }

  const exists = await prisma.user.findUnique({ where: { username } })
  if (exists) return res.status(400).json({ message: '用户名已存在' })
//bcrypt.hash注册时把密码加密成一串乱码存入数据库
//bcrypt.compare登录时把用户输入的密码和数据库的密码对比
  const hashed = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({
    data: { username, password: hashed, role }
  })

  res.json({ message: '注册成功', userId: user.id, role: user.role })
})

// 登录
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body

  const user = await prisma.user.findUnique({ where: { username } })
  if (!user) return res.status(400).json({ message: '用户不存在' })

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) return res.status(400).json({ message: '密码错误' })

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    SECRET,
    { expiresIn: '7d' }
  )

  res.json({ message: '登录成功', token, role: user.role })
})

// 验证token的中间件（任何人登录都能用）
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ message: '请先登录' })
  try {
    const decoded = jwt.verify(token, SECRET)
    req.user = decoded
    next()
  } catch (err) {
    res.status(401).json({ message: 'token无效或已过期' })
  }
}

// 验证身份必须是商家
function merchantOnly(req, res, next) {
  if (req.user.role !== 'merchant') {
    return res.status(403).json({ message: '只有商家才能执行此操作' })
  }
  next()
}

// 商家上架商品（需要登录 + 必须是商家）
app.post('/api/products', authMiddleware, merchantOnly, async (req, res) => {
  const { name, description, price, stock, imageUrl, categoryId } = req.body

  const product = await prisma.product.create({
    data: {
      name,
      description,
      price,
      stock,
      imageUrl,
      categoryId,
      merchantId: req.user.id   // 自动绑定成当前登录的商家
    }
  })

  res.json({ message: '商品上架成功', product })
})

// 商家查看自己的商品列表
app.get('/api/products/mine', authMiddleware, merchantOnly, async (req, res) => {
  const products = await prisma.product.findMany({
    where: { merchantId: req.user.id }
  })
  res.json(products)
})

// 顾客浏览所有商品（不需要登录）
app.get('/api/products', async (req, res) => {
  const products = await prisma.product.findMany({
    include: { category: true }
  })
  res.json(products)
})

// 查看单个商品详情（不需要登录）
app.get('/api/products/:id', async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { id: Number(req.params.id) },
    include: { category: true }
  })
  if (!product) return res.status(404).json({ message: '商品不存在' })
  res.json(product)
})

// 顾客添加收货地址
app.post('/api/addresses', authMiddleware, async (req, res) => {
  const { receiver, phone, province, city, detail, isDefault } = req.body

  const address = await prisma.address.create({
    data: {
      receiver, phone, province, city, detail,
      isDefault: isDefault || false,
      userId: req.user.id
    }
  })

  res.json({ message: '地址添加成功', address })
})

// 顾客查看自己的地址列表
app.get('/api/addresses', authMiddleware, async (req, res) => {
  const addresses = await prisma.address.findMany({
    where: { userId: req.user.id }
  })
  res.json(addresses)
})

// 顾客创建订单
app.post('/api/orders', authMiddleware, async (req, res) => {
  const { addressId, items } = req.body
  // items格式：[{ productId: 1, quantity: 2 }, { productId: 3, quantity: 1 }]

  let totalAmount = 0
  const orderItemsData = []

  // 检查每个商品，计算总金额
  for (const item of items) {
    const product = await prisma.product.findUnique({
      where: { id: item.productId }
    })

    if (!product) {
      return res.status(400).json({ message: `商品ID${item.productId}不存在` })
    }
    if (product.stock < item.quantity) {
      return res.status(400).json({ message: `${product.name}库存不足` })
    }

    totalAmount += product.price * item.quantity
    orderItemsData.push({
      productId: item.productId,
      quantity: item.quantity,
      price: product.price   // 记录下单时的价格
    })
  }

  // 创建订单（同时创建关联的OrderItem）
  const order = await prisma.order.create({
    data: {
      customerId: req.user.id,
      addressId,
      totalAmount,
      items: {
        create: orderItemsData
      }
    },
    include: { items: true }
  })

  // 扣减每个商品的库存
  for (const item of items) {
    await prisma.product.update({
      where: { id: item.productId },
      data: { stock: { decrement: item.quantity } }
    })
  }

  res.json({ message: '下单成功', order })
})

app.listen(3001, () => {
  console.log('MiniShop server running on port 3001')
})